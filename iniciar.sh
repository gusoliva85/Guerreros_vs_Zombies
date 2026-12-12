#!/usr/bin/env bash
# Lanzador Linux: cierra puertos previos, levanta backend, frontend y abre el navegador.
# Se puede ejecutar con doble clic desde "Iniciar Guerreros vs Zombies.desktop" o con ./iniciar.sh
cd "$(dirname "$(readlink -f "$0")")"
BACK_PORT=4310; FRONT_PORT=5310
URL="http://localhost:$FRONT_PORT"

pausa() { echo; read -r -p "Presioná Enter para cerrar esta ventana..." _; }

# Node/npm: si se abre desde el escritorio no se carga ~/.zshrc, así que buscamos fnm / nvm a mano.
if ! command -v npm >/dev/null 2>&1; then
  for F in "$HOME/.local/share/fnm" "$HOME/.fnm"; do [ -x "$F/fnm" ] && export PATH="$F:$PATH"; done
  if command -v fnm >/dev/null 2>&1; then eval "$(fnm env --shell bash)"; fnm use default >/dev/null 2>&1 || true; fi
  [ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "ERROR: no encuentro Node.js / npm. Instalalo (https://nodejs.org) y volvé a intentar."
  pausa; exit 1
fi
echo "Node $(node -v)"

echo "[1/4] Cerrando puertos de ejecuciones anteriores..."
for P in $BACK_PORT $FRONT_PORT; do
  PIDS=$(lsof -ti tcp:$P -sTCP:LISTEN 2>/dev/null)
  if [ -n "$PIDS" ]; then echo "   - Puerto $P ocupado (PID $PIDS), cerrando..."; kill $PIDS 2>/dev/null; sleep 0.5; fi
done

echo "[2/4] Backend en el puerto $BACK_PORT..."
[ -d backend/node_modules ] || (cd backend && npm install) || { echo "Falló npm install del backend"; pausa; exit 1; }
(cd backend && setsid nohup npm start > ../backend.log 2>&1 < /dev/null &)

echo "[3/4] Frontend en el puerto $FRONT_PORT..."
[ -d frontend/node_modules ] || (cd frontend && npm install) || { echo "Falló npm install del frontend"; pausa; exit 1; }
(cd frontend && setsid nohup npm run dev > ../frontend.log 2>&1 < /dev/null &)

echo "[4/4] Esperando a que el juego esté listo..."
for i in $(seq 1 120); do
  curl -s -o /dev/null "$URL" && break
  sleep 0.5
done
if ! curl -s -o /dev/null "$URL"; then
  echo "ERROR: el frontend no arrancó. Últimas líneas de frontend.log:"; tail -n 20 frontend.log
  pausa; exit 1
fi

xdg-open "$URL" >/dev/null 2>&1 &
echo
echo "Listo: $URL   (todo desbloqueado: $URL/?todo)"
echo "Los servidores siguen corriendo aunque cierres esta ventana. Logs: backend.log / frontend.log"
sleep 4
