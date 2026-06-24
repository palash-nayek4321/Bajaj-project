# Chitkara BFHL 


- `backend/` - Express server implementing the BFHL challenge (single-file `server.js`).
- `frontend/` - Single-file React component `App.jsx` for quick integration into a Vite app.





Endpoints:
- GET / -> { status: 'ok' }
- POST /bfhl -> accepts { data: ["A->B","A->C"] }
