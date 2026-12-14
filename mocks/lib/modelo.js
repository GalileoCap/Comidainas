// Modelo y cálculos de los mocks: estado en memoria y las funciones puras de docs/design.md.
const DAY = 86400000;
const NAMES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MEALS = [["almuerzo", "Almuerzo"], ["cena", "Cena"]];
const GUSTO = ["", "poco", "normal", "mucho"];
const TODAY = "2026-12-13";
const toMs = (d) => Date.parse(d + "T00:00:00Z");
const fromMs = (ms) => new Date(ms).toISOString().slice(0, 10);
const addDays = (d, n) => fromMs(toMs(d) + n * DAY);
const diffDays = (a, b) => Math.round((toMs(a) - toMs(b)) / DAY);
const weekday = (d) => new Date(toMs(d)).getUTCDay();
const label = (d) => `${NAMES[weekday(d)]} ${Number(d.slice(8))}`;
const fmt = (n) => Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "");
const hm = (m) => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + " min" : ""}` : `${m} min`;
let nextId = 100;
const newId = () => String(nextId++);
// Paso: texto, minutos, pasivo, de qué pasos depende (true: del anterior, o una lista de índices), utensilios, días que se adelanta.
// ings: los ingredientes que usa el paso. Un paso adelantado adelanta la compra de esos ingredientes.
const P = (texto, min, pasivo, depende, utens, adelanto = 0, ings = []) => ({ texto, min, pasivo, depende, utens, adelanto, ings });

let S = {
  version: 3,
  noPuedoComprar: [2],
  sinCocinar: ["2026-12-17"],
  personas: { almuerzo: 1, cena: 2 },
  utensilios: { "olla grande": 1, "olla chica": 1, "sartén": 1, "tabla": 1, "cuchillo": 2, "bowl": 2, "fuente de horno": 1, "colador": 1, "molde": 1 },
  ingredientes: {
    huevo: { nombre: "Huevos", unidad: "u", dura: 21 },
    espinaca: { nombre: "Espinaca", unidad: "atado", dura: 3 },
    zapallo: { nombre: "Zapallo", unidad: "kg", dura: 20 },
    choclo: { nombre: "Choclo en lata", unidad: "lata", dura: 365 },
    cebolla: { nombre: "Cebolla", unidad: "u", dura: 20 },
    morron: { nombre: "Morrón", unidad: "u", dura: 7 },
    queso: { nombre: "Queso cremoso", unidad: "g", dura: 14 },
    tapas: { nombre: "Tapas de tarta", unidad: "paq", dura: 10 },
    lenteja: { nombre: "Lentejas", unidad: "g", dura: 365 },
    zanahoria: { nombre: "Zanahoria", unidad: "u", dura: 14 },
    chorizo: { nombre: "Chorizo colorado", unidad: "u", dura: 10 },
    carne: { nombre: "Nalga para milanesa", unidad: "g", dura: 2 },
    picada: { nombre: "Carne picada", unidad: "g", dura: 2 },
    tortilla: { nombre: "Tortillas", unidad: "paq", dura: 14 },
    palta: { nombre: "Palta", unidad: "u", dura: 4 },
    pan: { nombre: "Pan rallado", unidad: "g", dura: 90 },
    lechuga: { nombre: "Lechuga", unidad: "planta", dura: 4 },
    tomate: { nombre: "Tomate", unidad: "u", dura: 6 },
    harina: { nombre: "Harina", unidad: "g", dura: 180 },
    azucar: { nombre: "Azúcar", unidad: "g", dura: 365 },
    naranja: { nombre: "Naranja", unidad: "u", dura: 14 },
  },
  recetas: [
    { id: "r1", nombre: "Tarta de espinaca", tipo: "comida", categoria: "Tartas", gusto: 3, platos: 6, dura: 3,
      ingredientes: [["tapas", 1], ["espinaca", 2], ["cebolla", 2], ["huevo", 4], ["queso", 200]],
      pasos: [P("Poner a hervir agua", 2, false, false, ["olla grande"]), P("Esperar el hervor y blanquear la espinaca", 8, true, true, ["olla grande"]),
        P("Picar 2 cebollas", 6, false, false, ["tabla", "cuchillo"]), P("Rehogar la cebolla", 10, false, true, ["sartén"]),
        P("Escurrir y mezclar con huevos y queso", 5, false, [1, 3], ["colador", "bowl"]), P("Armar la tarta", 5, false, true, ["fuente de horno"]),
        P("Hornear", 40, true, true, ["fuente de horno"])] },
    { id: "r5", nombre: "Tarta de zapallo", tipo: "comida", categoria: "Tartas", gusto: 3, platos: 6, dura: 3,
      ingredientes: [["tapas", 1], ["zapallo", 1], ["cebolla", 1], ["huevo", 3], ["queso", 150]],
      pasos: [P("Pelar y cortar el zapallo", 10, false, false, ["tabla", "cuchillo"], 1, ["zapallo"]), P("Hervir el zapallo", 20, true, true, ["olla grande"], 1),
        P("Pisar y mezclar", 5, false, true, ["bowl"]), P("Armar y hornear", 45, true, true, ["fuente de horno"])] },
    { id: "r6", nombre: "Tarta de choclo", tipo: "comida", categoria: "Tartas", gusto: 1, platos: 6, dura: 3,
      ingredientes: [["tapas", 1], ["choclo", 2], ["cebolla", 1], ["huevo", 3]],
      pasos: [P("Mezclar y armar", 10, false, false, ["bowl", "fuente de horno"]), P("Hornear", 40, true, true, ["fuente de horno"])] },
    { id: "r2", nombre: "Guiso de lentejas", tipo: "comida", categoria: "Guisos", gusto: 2, platos: 8, dura: 4,
      ingredientes: [["lenteja", 500], ["cebolla", 2], ["morron", 1], ["zanahoria", 2], ["chorizo", 2]],
      pasos: [P("Remojar las lentejas", 1, false, false, ["bowl"], 1, ["lenteja"]), P("Picar cebolla, morrón y zanahoria", 12, false, false, ["tabla", "cuchillo"]),
        P("Rehogar con el chorizo", 10, false, true, ["olla grande"]), P("Cocinar con las lentejas", 50, true, true, ["olla grande"])] },
    { id: "r3", nombre: "Milanesas", tipo: "comida", categoria: "Milanesas", gusto: 2, platos: 4, dura: 2,
      ingredientes: [["carne", 800], ["huevo", 3], ["pan", 300]],
      pasos: [P("Cortar y rebozar", 20, false, false, ["tabla", "cuchillo", "bowl"]), P("Hornear", 25, true, true, ["fuente de horno"])] },
    { id: "r7", nombre: "Tacos", tipo: "comida", categoria: "Rapiditas", gusto: 3, platos: 2, dura: 1,
      ingredientes: [["tortilla", 1], ["picada", 400], ["palta", 1], ["tomate", 2]],
      pasos: [P("Saltear la carne", 12, false, false, ["sartén"]), P("Cortar palta y tomate", 6, false, false, ["tabla", "cuchillo"])] },
    { id: "r4", nombre: "Ensalada", tipo: "comida", categoria: "Ensaladas", gusto: 2, platos: 2, dura: 1,
      ingredientes: [["lechuga", 1], ["tomate", 2]],
      pasos: [P("Lavar y cortar", 8, false, false, ["tabla", "cuchillo", "bowl"])] },
    { id: "r8", nombre: "Torta de naranja", tipo: "snack", categoria: "Tortas", gusto: 3, platos: 10, dura: 5,
      ingredientes: [["harina", 300], ["azucar", 200], ["huevo", 3], ["naranja", 2]],
      pasos: [P("Rallar y exprimir las naranjas", 8, false, false, ["bowl"]), P("Batir y mezclar", 10, false, true, ["bowl"]),
        P("Hornear", 40, true, true, ["molde"])] },
  ],
  metas: [
    { que: "categoria", cual: "Tartas", min: 1, fuente: "owner" },
    { que: "categoria", cual: "Rapiditas", min: 1, fuente: "owner" },
  ],
  cocciones: [
    { id: "c1", receta: "r1", fecha: "2026-12-14", mult: 1 },
    { id: "c2", receta: "r8", fecha: "2026-12-15", mult: 1 },
  ],
  comidas: {
    "2026-12-14|almuerzo": { tipo: "casa", personas: 1, asign: [["c1", 1]] },
    "2026-12-14|cena": { tipo: "casa", personas: 2, asign: [["c1", 2]] },
    "2026-12-15|almuerzo": { tipo: "nada", personas: 1, asign: [] },
    "2026-12-15|cena": { tipo: "afuera", personas: 2, asign: [], nota: "cumple de Juli" },
  },
};
let weekStart = "2026-12-14";

// Núcleo: funciones puras del estado.
const receta = (id) => S.recetas.find((r) => r.id === id);
const coccion = (id) => S.cocciones.find((c) => c.id === id);
const esSnack = (c) => receta(c.receta).tipo === "snack";
const producidos = (c) => receta(c.receta).platos * c.mult;
const vence = (c) => addDays(c.fecha, receta(c.receta).dura);
const comida = (d, m) => S.comidas[`${d}|${m}`] ?? { tipo: "casa", personas: S.personas[m], asign: [] };
const semana = () => [...Array(7)].map((_, i) => addDays(weekStart, i));
const cubiertos = (cm) => cm.asign.reduce((a, [, p]) => a + p, 0);
function asignados(cid, hasta) {
  let n = 0;
  for (const [k, v] of Object.entries(S.comidas)) {
    if (hasta && k.slice(0, 10) > hasta) continue;
    for (const [c, p] of v.asign) if (c === cid) n += p;
  }
  return n;
}
const libres = (c) => producidos(c) - asignados(c.id);
const comible = (c, d) => c.fecha <= d && d < vence(c);
const huecos = () => semana().flatMap((d) => MEALS.map(([m]) => [d, m, comida(d, m)]))
  .filter(([, , cm]) => cm.tipo === "casa" && cubiertos(cm) < cm.personas);
const depsDe = (pasos, i) => {
  const d = pasos[i].depende;
  return Array.isArray(d) ? d : d && i > 0 ? [i - 1] : [];
};
const perdidos = (c) => esSnack(c) ? 0 : producidos(c) - asignados(c.id, addDays(vence(c), -1));

function repartir() {
  for (const [d, m] of huecos()) {
    if (comida(d, m).manual) continue;
    const cm = structuredClone(comida(d, m));
    let falta = cm.personas - cubiertos(cm);
    const cands = S.cocciones.filter((c) => !esSnack(c) && comible(c, d))
      .sort((a, b) => vence(a).localeCompare(vence(b)) || libres(a) - libres(b));
    for (const c of cands) {
      const p = Math.min(falta, libres(c));
      if (p <= 0) continue;
      const ya = cm.asign.find(([id]) => id === c.id);
      if (ya) ya[1] += p; else cm.asign.push([c.id, p]);
      falta -= p;
      S.comidas[`${d}|${m}`] = cm;
      if (falta <= 0) break;
    }
  }
}

function metasDeLaSemana() {
  const ds = semana();
  const delaSemana = S.cocciones.filter((c) => ds.includes(c.fecha));
  return S.metas.map((mt) => {
    const n = delaSemana.filter((c) => mt.que === "categoria" ? receta(c.receta).categoria === mt.cual : c.receta === mt.cual).length;
    return { ...mt, n, ok: (mt.min === undefined || n >= mt.min) && (mt.max === undefined || n <= mt.max) };
  });
}

function puntuar(r, d, mult) {
  // Simula el reparto completo con la candidata agregada y mide qué se come y qué se tira.
  const faltan = () => huecos().reduce((a, [, , cm]) => a + cm.personas - cubiertos(cm), 0);
  const tirados = () => S.cocciones.reduce((a, x) => a + perdidos(x), 0);
  const antes = S;
  const huecosAntes = faltan();
  const tiradosAntes = tirados();
  S = structuredClone(antes);
  S.cocciones.push({ id: "sim", receta: r.id, fecha: d, mult });
  repartir();
  const huecosDespues = faltan();
  const tira = tirados() - tiradosAntes;
  S = antes;
  const come = huecosAntes - huecosDespues;
  if (come === 0) return null;
  const razones = [`cubre ${come} plato${come > 1 ? "s" : ""}`];
  let score = 3 * come - 4 * Math.max(0, tira);
  if (tira > 0) razones.push(`se tirarían ${tira}`);
  for (const mt of metasDeLaSemana()) {
    const cuenta = mt.que === "categoria" ? r.categoria === mt.cual : r.id === mt.cual;
    if (cuenta && mt.min !== undefined && mt.n < mt.min) { score += 8; razones.push(`cumple ${mt.cual} ≥ ${mt.min}`); }
    if (cuenta && mt.max !== undefined && mt.n >= mt.max) score -= 20;
  }
  score += 2 * r.gusto;
  if (r.gusto === 3) razones.push("te gusta mucho");
  if (S.sinCocinar.includes(d)) score -= 10;
  const cerca = (x) => Math.abs(diffDays(x.fecha, d)) < 7;
  const repetidas = S.cocciones.filter((x) => x.receta === r.id && cerca(x)).length;
  if (repetidas) { score -= 6 * repetidas; razones.push("repetida esta semana"); }
  score -= 2 * S.cocciones.filter((x) => receta(x.receta).categoria === r.categoria && cerca(x)).length;
  return { score, razones };
}

function proponer() {
  repartir();
  for (let vuelta = 0; vuelta < 14 && huecos().length; vuelta++) {
    let mejor = null;
    for (const d of semana()) {
      if (d <= TODAY) continue;
      for (const r of S.recetas.filter((x) => x.tipo === "comida")) {
        for (const mult of [1, 2]) { const p = puntuar(r, d, mult);
        if (p && (!mejor || p.score > mejor.score)) mejor = { ...p, r, d, mult }; }
      }
    }
    if (!mejor || mejor.score <= 0) break;
    S.cocciones.push({ id: newId(), receta: mejor.r.id, fecha: mejor.d, mult: mejor.mult, propuesta: true, razones: mejor.razones });
    repartir();
  }
}

function idasAComprar() {
  const ventanas = [];
  for (const c of S.cocciones) {
    const r = receta(c.receta);
    for (const [ing, cant] of r.ingredientes) {
      const dura = S.ingredientes[ing].dura;
      const antes = Math.max(0, ...r.pasos.filter((p) => p.ings?.includes(ing)).map((p) => p.adelanto));
      const hasta = addDays(c.fecha, -antes);
      const desde = [addDays(hasta, 1 - dura), TODAY].sort()[1];
      ventanas.push({ ing, cant: cant * c.mult, desde, hasta, para: `${r.nombre} (${label(c.fecha)})` });
    }
  }
  ventanas.sort((a, b) => a.hasta.localeCompare(b.hasta));
  const idas = [];
  const sinDia = [];
  for (const v of ventanas) {
    if (idas.some((t) => v.desde <= t && t <= v.hasta)) continue;
    let d = v.hasta;
    while (d >= v.desde && S.noPuedoComprar.includes(weekday(d))) d = addDays(d, -1);
    if (d < v.desde) sinDia.push(v); else idas.push(d);
  }
  idas.sort();
  const porIda = Object.fromEntries(idas.map((t) => [t, {}]));
  for (const v of ventanas) {
    const t = [...idas].reverse().find((x) => v.desde <= x && x <= v.hasta);
    if (!t) continue;
    const it = (porIda[t][v.ing] ??= { ing: v.ing, cant: 0, para: [] });
    it.cant += v.cant;
    it.para.push(v.para);
  }
  return { porIda, sinDia };
}

function pasosDelDia(d) {
  // Los pasos de cada cocción que caen el día d, con sus dependencias dentro del mismo día.
  const tareas = [];
  for (const c of S.cocciones) {
    const r = receta(c.receta);
    r.pasos.forEach((p, i) => {
      if (addDays(c.fecha, -p.adelanto) !== d) return;
      const deps = depsDe(r.pasos, i).filter((j) => addDays(c.fecha, -r.pasos[j].adelanto) === d).map((j) => `${c.id}:${j}`);
      tareas.push({ id: `${c.id}:${i}`, receta: r.nombre, para: c.fecha, ...p, deps });
    });
  }
  return tareas;
}

function ordenarCocina(tareas) {
  // Un cocinero: los pasivos arrancan apenas pueden, el activo listo con camino restante más largo va primero.
  const byId = Object.fromEntries(tareas.map((t) => [t.id, t]));
  const cola = (t) => t.min + Math.max(0, ...tareas.filter((x) => x.deps.includes(t.id)).map(cola));
  const enUso = {};
  const libre = (t) => t.utens.every((u) => (enUso[u] ?? 0) < (S.utensilios[u] ?? 1));
  const tomar = (t, now) => { t.start = now; t.end = now + t.min; for (const u of t.utens) enUso[u] = (enUso[u] ?? 0) + 1; };
  let now = 0;
  const corriendo = [];
  let pendientes = [...tareas];
  while (pendientes.length) {
    for (const t of corriendo.filter((x) => x.end <= now)) {
      for (const u of t.utens) enUso[u] -= 1;
      corriendo.splice(corriendo.indexOf(t), 1);
    }
    const listo = (t) => t.deps.every((id) => byId[id].end !== undefined && byId[id].end <= now) && libre(t);
    for (const t of pendientes.filter((x) => x.pasivo)) if (listo(t)) { tomar(t, now); corriendo.push(t); }
    pendientes = pendientes.filter((t) => t.start === undefined);
    if (!corriendo.some((t) => !t.pasivo)) {
      const act = pendientes.filter((t) => !t.pasivo && listo(t)).sort((a, b) => cola(b) - cola(a))[0];
      if (act) { tomar(act, now); corriendo.push(act); pendientes = pendientes.filter((t) => t !== act); }
    }
    if (!corriendo.length && pendientes.length) return { tareas, total: now, bloqueado: pendientes };
    now = Math.min(...corriendo.map((t) => t.end));
  }
  return { tareas, total: Math.max(0, ...tareas.map((t) => t.end)), bloqueado: [] };
}

function quitarCoccion(id) {
  S.cocciones = S.cocciones.filter((c) => c.id !== id);
  for (const v of Object.values(S.comidas)) v.asign = v.asign.filter(([c]) => c !== id);
}

const setEstado = (nuevo) => { S = nuevo; };
const setSemana = (d) => { weekStart = d; };

export {
  DAY, NAMES, MEALS, GUSTO, TODAY, addDays, diffDays, weekday, label, fmt, hm, newId, P,
  S, weekStart, setEstado, setSemana,
  receta, coccion, esSnack, producidos, vence, comida, semana, cubiertos, asignados, libres, comible,
  huecos, depsDe, perdidos, repartir, metasDeLaSemana, puntuar, proponer, idasAComprar, pasosDelDia,
  ordenarCocina, quitarCoccion,
};
