/* =====================================================
   Logic Services - Rutas de entrega
   Estructuras de datos:
   - ciudades: vector (arreglo) con los nombres de las ciudades
   - matriz:   matriz de adyacencia; matriz[i][j] = distancia en km
               entre la ciudad i y la ciudad j (0 = no hay conexión)
   ===================================================== */

const ciudades = [];
const matriz = [];

/* ---------- Referencias al DOM ---------- */
const txtCiudad        = document.getElementById("txtCiudad");
const btnAgregarCiudad = document.getElementById("btnAgregarCiudad");
const msgCiudad        = document.getElementById("msgCiudad");
const listaCiudades    = document.getElementById("listaCiudades");
const dlCiudades       = document.getElementById("dlCiudades");

const txtOrigen        = document.getElementById("txtOrigen");
const txtDestino       = document.getElementById("txtDestino");
const txtDistancia     = document.getElementById("txtDistancia");
const btnAgregarRuta   = document.getElementById("btnAgregarRuta");
const msgRuta          = document.getElementById("msgRuta");

const txtCalcOrigen    = document.getElementById("txtCalcOrigen");
const txtCalcDestino   = document.getElementById("txtCalcDestino");
const btnRutaDirecta   = document.getElementById("btnRutaDirecta");
const btnMejorRuta     = document.getElementById("btnMejorRuta");
const msgCalculo       = document.getElementById("msgCalculo");
const lblRutaDirecta   = document.getElementById("lblRutaDirecta");
const lblMejorRuta     = document.getElementById("lblMejorRuta");

/* ---------- Utilidades ---------- */
function mostrarMensaje(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = "mensaje " + (tipo || "");
}

// Devuelve la posición de la ciudad en el vector (sin distinguir mayúsculas) o -1
function buscarCiudad(nombre) {
  const buscado = nombre.trim().toLowerCase();
  return ciudades.findIndex(c => c.toLowerCase() === buscado);
}

/* ---------- Lista y sugerencias ---------- */
function mostrarCiudades() {
  listaCiudades.innerHTML = "";
  dlCiudades.innerHTML = "";

  if (ciudades.length === 0) {
    const li = document.createElement("li");
    li.className = "vacio";
    li.textContent = "Aún no hay ciudades registradas.";
    listaCiudades.appendChild(li);
    return;
  }

  ciudades.forEach(nombre => {
    const li = document.createElement("li");
    li.textContent = nombre;
    listaCiudades.appendChild(li);

    const op = document.createElement("option");
    op.value = nombre;
    dlCiudades.appendChild(op);
  });
}

/* ---------- Habilitar / deshabilitar botones ---------- */
function validarFormularioRuta() {
  btnAgregarRuta.disabled =
    txtOrigen.value.trim() === "" ||
    txtDestino.value.trim() === "" ||
    txtDistancia.value.trim() === "";
}

function validarFormularioCalculo() {
  const habilitar =
    txtCalcOrigen.value.trim() !== "" &&
    txtCalcDestino.value.trim() !== "";
  btnRutaDirecta.disabled = !habilitar;
  btnMejorRuta.disabled = !habilitar;
}

/* ---------- RF1: Agregar ciudad ---------- */
function agregarCiudad() {
  const nombre = txtCiudad.value.trim();

  if (nombre === "") {
    mostrarMensaje(msgCiudad, "Escribe el nombre de la ciudad.", "error");
    return;
  }
  if (buscarCiudad(nombre) !== -1) {
    mostrarMensaje(msgCiudad, `La ciudad "${nombre}" ya está registrada.`, "error");
    return;
  }

  // Guardar en el vector
  ciudades.push(nombre);

  // Crecer la matriz: nueva columna en cada fila existente y una fila nueva
  matriz.forEach(fila => fila.push(0));
  matriz.push(new Array(ciudades.length).fill(0));

  mostrarCiudades();
  mostrarMensaje(msgCiudad, `Ciudad "${nombre}" agregada.`, "ok");
  txtCiudad.value = "";
  txtCiudad.focus();
}

/* ---------- RF2: Agregar ruta ---------- */
function agregarRuta() {
  const origen = buscarCiudad(txtOrigen.value);
  const destino = buscarCiudad(txtDestino.value);
  const distancia = parseFloat(txtDistancia.value);

  if (origen === -1 || destino === -1) {
    mostrarMensaje(msgRuta, "El origen y el destino deben estar en la lista de ciudades.", "error");
    return;
  }
  if (origen === destino) {
    mostrarMensaje(msgRuta, "El origen y el destino deben ser ciudades distintas.", "error");
    return;
  }
  if (isNaN(distancia) || distancia <= 0) {
    mostrarMensaje(msgRuta, "La distancia debe ser un número mayor a 0.", "error");
    return;
  }
  // Ruta duplicada (se considera la misma ruta en ambos sentidos)
  if (matriz[origen][destino] > 0) {
    mostrarMensaje(
      msgRuta,
      `La ruta ${ciudades[origen]} - ${ciudades[destino]} ya fue ingresada.`,
      "error"
    );
    return;
  }

  // Guardar en la matriz de adyacencia (conexión en ambos sentidos)
  matriz[origen][destino] = distancia;
  matriz[destino][origen] = distancia;

  mostrarMensaje(
    msgRuta,
    `Ruta guardada: ${ciudades[origen]} - ${ciudades[destino]} (${distancia} km).`,
    "ok"
  );

  txtOrigen.value = "";
  txtDestino.value = "";
  txtDistancia.value = "";
  validarFormularioRuta();
  txtOrigen.focus();
}

/* ---------- Validación común para el cálculo (RF3) ---------- */
// Devuelve { origen, destino } (posiciones) o null si hay un error
function obtenerParaCalculo() {
  const origen = buscarCiudad(txtCalcOrigen.value);
  const destino = buscarCiudad(txtCalcDestino.value);

  if (origen === -1 || destino === -1) {
    mostrarMensaje(msgCalculo, "El origen y el destino deben estar en la lista de puntos de entrega.", "error");
    return null;
  }
  if (origen === destino) {
    mostrarMensaje(msgCalculo, "El origen y el destino deben ser ciudades distintas.", "error");
    return null;
  }
  mostrarMensaje(msgCalculo, "", "");
  return { origen, destino };
}

/* ---------- Ruta directa (RF3 + RF4) ---------- */
function calcularRutaDirecta() {
  const datos = obtenerParaCalculo();
  if (!datos) return;

  const km = matriz[datos.origen][datos.destino];
  const o = ciudades[datos.origen];
  const d = ciudades[datos.destino];

  lblRutaDirecta.textContent = km > 0 ? `${o} → ${d} (${km} km)` : "No existe";
}

/* ---------- Mejor ruta (RF3 + RF4) ----------
   Se recorren todos los caminos posibles (sin repetir ciudades) usando la
   matriz de adyacencia, se suman las distancias de cada camino y se
   comparan para quedarse con el de menor distancia total. */
function calcularMejorRuta() {
  const datos = obtenerParaCalculo();
  if (!datos) return;

  const n = ciudades.length;
  const visitado = new Array(n).fill(false);
  let mejorCamino = null;
  let mejorDistancia = Infinity;

  function explorar(actual, camino, acumulado) {
    if (acumulado >= mejorDistancia) return;            // ya no puede mejorar

    if (actual === datos.destino) {                     // llegamos: comparar
      mejorDistancia = acumulado;
      mejorCamino = camino.slice();
      return;
    }

    for (let sig = 0; sig < n; sig++) {
      if (matriz[actual][sig] > 0 && !visitado[sig]) {
        visitado[sig] = true;
        camino.push(sig);
        explorar(sig, camino, acumulado + matriz[actual][sig]);
        camino.pop();
        visitado[sig] = false;
      }
    }
  }

  visitado[datos.origen] = true;
  explorar(datos.origen, [datos.origen], 0);

  if (mejorCamino === null) {
    lblMejorRuta.textContent = "No existe";
    return;
  }

  const texto = mejorCamino.map(i => ciudades[i]).join(" - ");
  const total = Math.round(mejorDistancia * 100) / 100;
  lblMejorRuta.textContent = `${texto} (${total} km)`;
}

/* ---------- Eventos ---------- */
btnAgregarCiudad.addEventListener("click", agregarCiudad);
txtCiudad.addEventListener("keydown", e => {
  if (e.key === "Enter") agregarCiudad();
});

[txtOrigen, txtDestino, txtDistancia].forEach(el =>
  el.addEventListener("input", validarFormularioRuta)
);
btnAgregarRuta.addEventListener("click", agregarRuta);

[txtCalcOrigen, txtCalcDestino].forEach(el =>
  el.addEventListener("input", validarFormularioCalculo)
);
btnRutaDirecta.addEventListener("click", calcularRutaDirecta);
btnMejorRuta.addEventListener("click", calcularMejorRuta);

/* Estado inicial */
mostrarCiudades();
validarFormularioRuta();
validarFormularioCalculo();