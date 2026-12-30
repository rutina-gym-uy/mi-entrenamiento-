const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copia = o => JSON.parse(JSON.stringify(o));
const num = t => { const n = parseFloat(String(t).replace(',', '.')); return isFinite(n) && n >= 0 ? n : null; };
const kg = n => String(n).replace('.', ',');

let rutina, ajustes, sesiones = [], borrador = null;
let graficoEj = 'sentadilla', agrupar = 'semana';
const MUSCULOS = [...new Set(CATALOGO.map(c => c[1]))];
let filtro = '', busqueda = '';

// Suma el catálogo y la rutina nueva sin borrar lo que ya tenías.
function actualizar(r) {
  r ||= { ejercicios: {}, dias: copia(RUTINA_NUEVA), version: 2, nombre: 'Mi rutina', otras: [] };
  if (r.version !== 2) {
    r.otras = [{ nombre: 'Rutina anterior', dias: r.dias }];
    r.dias = copia(RUTINA_NUEVA); r.nombre = 'Mi rutina'; r.version = 2;
    for (const id in EJERCICIOS_BASE) if (r.ejercicios[id]) Object.assign(r.ejercicios[id], { nombre: EJERCICIOS_BASE[id].nombre, grupo: EJERCICIOS_BASE[id].grupo });
  }
  r.otras ||= [];
  for (const id in EJERCICIOS_BASE) r.ejercicios[id] ||= { ...EJERCICIOS_BASE[id] };
  return r;
}
// Grupo con el que se buscan alternativas.
const musculo = id => EJERCICIOS_BASE[id]?.grupo || rutina.ejercicios[id]?.grupo || '';

/* ---------- fechas ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const aFecha = s => new Date(s + 'T12:00:00');
const lunes = d => { const x = new Date(d); x.setHours(12,0,0,0); x.setDate(x.getDate() - (x.getDay()+6)%7); return x; };
const corta = s => aFecha(s).toLocaleDateString('es-UY', { day:'numeric', month:'short' });
const larga = s => aFecha(s).toLocaleDateString('es-UY', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

/* ---------- cálculos (solo con datos reales) ---------- */
const ordenadas = () => [...sesiones].sort((a,b) => a.fin - b.fin);
const semana = (ref = new Date()) => sesiones.filter(s => iso(lunes(aFecha(s.fecha))) === iso(lunes(ref)));
const maximo = e => Math.max(...e.sets.map(s => s.peso));
function anterior(ejId, antesDe = Infinity) {
  const l = ordenadas().filter(s => s.fin < antesDe).reverse();
  for (const s of l) { const e = s.ejercicios.find(x => x.ej === ejId); if (e) return { ...e, fecha: s.fecha }; }
  return null;
}
function proximos() {
  const principales = rutina.dias.filter(d => !d.opcional);
  const ultima = ordenadas().reverse().find(s => principales.some(d => d.id === s.diaId));
  const i = ultima ? (principales.findIndex(d => d.id === ultima.diaId) + 1) % principales.length : 0;
  return [principales[i], principales[(i+1) % principales.length]];
}
const numeroDia = d => 'Día ' + (rutina.dias.findIndex(x => x.id === d.id) + 1);

/* ---------- vistas ---------- */
const vistas = {
  inicio() {
    const [hoy, despues] = proximos(), sem = semana(), meta = ajustes.meta;
    const ult = ordenadas().pop();
    const mes = sesiones.filter(s => s.fecha.slice(0,7) === iso(new Date()).slice(0,7)).length;
    const dias = ['L','M','M','J','V','S','D'].map((n,i) => {
      const f = lunes(new Date()); f.setDate(f.getDate()+i);
      const si = sesiones.some(s => s.fecha === iso(f));
      return `<div style="flex:1;text-align:center"><div class="sub">${n}</div><div class="${si?'azul':'sub'}" style="font-size:22px">${si?'●':'○'}</div></div>`;
    }).join('');
    return `<p class="sub">${esc(larga(iso(new Date())))}</p>
    <div class="tarjeta destacada">
      <p class="sub">${borrador ? 'Sesión en curso' : 'Te toca'}</p>
      <h2>${borrador ? esc(borrador.diaNombre) : numeroDia(hoy) + ' · ' + esc(hoy.nombre)}</h2>
      <a class="boton principal ancho" href="#${borrador ? 'sesion' : 'dia/' + esc(hoy.id)}">${borrador ? 'Continuar entrenamiento' : 'Ver rutina y entrenar'}</a>
    </div>
    <div class="tarjeta"><p class="sub">Próxima sesión</p><h3>${numeroDia(despues)} · ${esc(despues.nombre)}</h3></div>
    <div class="tarjeta"><div class="fila entre"><h3>Progreso de la semana</h3><span class="azul">${sem.length} de ${meta}</span></div>
      <div class="barra"><i style="width:${Math.min(100, sem.length/meta*100)}%"></i></div><div class="fila" style="margin-top:10px">${dias}</div></div>
    <div class="grilla cuatro">
      <div class="tarjeta"><div class="num">${sem.length}</div><p class="sub">Sesiones esta semana</p></div>
      <div class="tarjeta"><div class="num">${mes}</div><p class="sub">Este mes</p></div>
      <div class="tarjeta"><div class="num">${sesiones.length}</div><p class="sub">En total</p></div>
      <div class="tarjeta"><div class="num" style="font-size:22px">${ult ? esc(corta(ult.fecha)) : '—'}</div><p class="sub">Último entrenamiento</p></div>
    </div>
    <div class="grilla"><a class="boton" href="#rutina">Ver la rutina</a><a class="boton" href="#historial">Ver historial</a></div>`;
  },

  rutina() {
    return `<h2>Rutina</h2>
    <div class="tarjeta"><label style="margin:0">Nombre de la rutina en uso<input data-c="rutina-nombre" value="${esc(rutina.nombre)}" maxlength="40"></label>
      <button class="ancho" data-a="copiar-rutina">Crear otra rutina (copia de esta)</button>
      ${rutina.otras.map((r, k) => `<div class="fila entre" style="margin-top:10px"><span>${esc(r.nombre)}</span><span class="fila"><button data-a="usar-rutina" data-i="${k}">Usar</button><button class="peligro" data-a="borrar-rutina" data-i="${k}">Borrar</button></span></div>`).join('')}</div>`
    + rutina.dias.map((d, k) => `<div class="tarjeta">
      <p class="sub">${numeroDia(d)}${d.opcional ? ' · opcional' : ''}</p><h3>${esc(d.nombre)}</h3>
      <p class="sub">Ejercicios: ${d.items.length}</p>
      <div class="fila" style="margin-top:8px"><a class="boton principal" href="#dia/${esc(d.id)}">Abrir</a><a class="boton" href="#editar/${esc(d.id)}">Editar</a>
      <button data-a="dia-subir" data-i="${k}" aria-label="Subir día">↑</button><button data-a="dia-bajar" data-i="${k}" aria-label="Bajar día">↓</button><button class="peligro" data-a="borrar-dia" data-i="${k}">Borrar</button></div></div>`).join('')
    + `<button class="principal ancho" data-a="nuevo-dia">+ Agregar un día</button>`;
  },

  elegir(modo, diaId, i) {
    const d = rutina.dias.find(x => x.id === diaId);
    const actual = modo === 'sesion' ? borrador?.ejercicios[i]?.ej : modo === 'cambiar' ? d?.items[i]?.ej : null;
    if (modo === 'sesion' ? !actual : !d) return vistas.rutina();
    return `<h2>${actual ? 'Cambiar ejercicio' : 'Agregar ejercicio'}</h2>
      ${actual ? `<p class="sub">En lugar de: ${esc(rutina.ejercicios[actual]?.nombre)}</p>` : ''}
      <label>Músculo<select data-c="filtro"><option value="">Todos</option>${MUSCULOS.map(m => `<option ${m===filtro?'selected':''}>${esc(m)}</option>`).join('')}</select></label>
      <label>Buscar<input type="search" data-c="buscar" value="${esc(busqueda)}" placeholder="Nombre del ejercicio"></label>
      <div id="lista" style="margin-top:12px">${lista(actual)}</div>
      ${modo === 'sesion' ? '' : `<a class="boton ancho" href="#ficha/nuevo/${esc(diaId)}/${actual ? +i : 'x'}">+ Crear uno que no está</a>`}`;
  },

  ficha(id, diaId, i) {
    const e = id === 'nuevo' ? { nombre:'', grupo: filtro || MUSCULOS[0], descanso:75 } : rutina.ejercicios[id];
    if (!e) return vistas.rutina();
    const grupos = [...new Set([...MUSCULOS, e.grupo])];
    return `<h2>${id === 'nuevo' ? 'Ejercicio nuevo' : 'Editar ejercicio'}</h2><div class="tarjeta">${id === 'nuevo' ? '' : fotos(id)}
      <form data-f="ficha" data-id="${esc(id)}" data-d="${esc(diaId)}" data-i="${esc(i)}">
        <label>Nombre<input name="nombre" maxlength="60" required value="${esc(e.nombre)}"></label>
        <label>Músculo<select name="grupo">${grupos.map(g => `<option ${g===e.grupo?'selected':''}>${esc(g)}</option>`).join('')}</select></label>
        <label>Descanso (segundos)<input type="number" name="descanso" min="0" max="600" value="${+e.descanso}"></label>
        <label>Foto propia (opcional)<input type="file" name="foto" accept="image/*"></label>
        <button class="principal ancho">Guardar</button></form></div>`;
  },

  dia(id) {
    const d = rutina.dias.find(x => x.id === id);
    if (!d) return vistas.rutina();
    return `<h2>${numeroDia(d)} · ${esc(d.nombre)}</h2>
      <button class="principal ancho" data-a="empezar" data-d="${esc(d.id)}" style="margin:0 0 12px">Empezar entrenamiento</button>`
      + d.items.map(it => {
        const e = rutina.ejercicios[it.ej], a = anterior(it.ej);
        return `<div class="tarjeta"><h3>${esc(e.nombre)}</h3><p class="sub">${esc(e.grupo)}</p>${fotos(it.ej)}
          <p>${+it.series} × ${esc(it.reps)} · descanso ${+e.descanso} s</p>
          ${a ? `<p class="sub">Última vez (${esc(corta(a.fecha))}): ${series(a)}</p>` : ''}
          <a class="boton ancho" href="#elegir/cambiar/${esc(d.id)}/${d.items.indexOf(it)}">🔁 Cambiar ejercicio</a></div>`;
      }).join('');
  },

  sesion() {
    if (!borrador) return vistas.inicio();
    return `<h2>${esc(borrador.diaNombre)}</h2>
      <label>Fecha<input type="date" data-c="fecha" value="${esc(borrador.fecha)}" max="${iso(new Date())}"></label>
      <p class="sub" style="margin:8px 0">Todo se guarda solo. Marcá la casilla al terminar cada serie.</p>`
    + borrador.ejercicios.map((e, i) => {
      const a = anterior(e.ej);
      return `<div class="tarjeta"><h3>${esc(e.nombre)}</h3><p class="sub">${esc(e.grupo)}</p>${fotos(e.ej)}
        <a class="boton ancho" href="#elegir/sesion/x/${i}" style="margin:0 0 10px">🔁 Cambiar ejercicio</a>
        <p>${e.sets.length} series × ${esc(e.reps)} reps · descanso ${+e.descanso} s</p>
        <p class="sub">${a ? `Última vez (${esc(corta(a.fecha))}): ${series(a)}` : 'Sin registros anteriores'}</p>
        <div class="serie cab"><span>Serie</span><span>Peso (kg)</span><span>Reps</span><span>Hecha</span></div>
        ${e.sets.map((s, j) => `<div class="serie ${s.hecha?'hecha':''}"><span>${j+1}</span>
          <input type="text" inputmode="decimal" aria-label="Peso serie ${j+1}" data-c="peso" data-i="${i}" data-j="${j}" value="${esc(s.peso)}" placeholder="kg">
          <input type="text" inputmode="numeric" aria-label="Repeticiones serie ${j+1}" data-c="reps" data-i="${i}" data-j="${j}" value="${esc(s.reps)}" placeholder="${esc(a?.sets[j]?.reps ?? 'reps')}">
          <input type="checkbox" aria-label="Serie ${j+1} completada" data-c="hecha" data-i="${i}" data-j="${j}" ${s.hecha?'checked':''}></div>`).join('')}
        <div class="fila" style="margin-top:10px"><button data-a="mas-serie" data-i="${i}">+ Serie</button><button data-a="menos-serie" data-i="${i}">− Serie</button><button data-a="descansar" data-s="${+e.descanso}">Descansar</button></div>
        <label>Observaciones<textarea rows="2" data-c="obs" data-i="${i}">${esc(e.obs)}</textarea></label></div>`;
    }).join('')
    + `<div class="tarjeta"><label style="margin:0">Observaciones generales<textarea rows="3" data-c="notas">${esc(borrador.notas)}</textarea></label></div>
      <button class="principal ancho" data-a="finalizar">Finalizar sesión</button>
      <button class="peligro ancho" data-a="descartar">Descartar sesión</button>`;
  },

  historial() {
    if (!sesiones.length) return `<h2>Historial</h2><div class="tarjeta">Todavía no hay entrenamientos. Cuando finalices el primero, aparece acá.</div>`;
    const grupos = new Map();
    for (const s of ordenadas().reverse()) {
      const clave = agrupar === 'semana' ? 'Semana del ' + corta(iso(lunes(aFecha(s.fecha)))) + ' ' + lunes(aFecha(s.fecha)).getFullYear()
        : aFecha(s.fecha).toLocaleDateString('es-UY', { month:'long', year:'numeric' });
      (grupos.get(clave) || grupos.set(clave, []).get(clave)).push(s);
    }
    return `<h2>Historial</h2><div class="fila" style="margin-bottom:12px">
      <button class="${agrupar==='semana'?'principal':''}" data-a="agrupar" data-v="semana">Semanal</button>
      <button class="${agrupar==='mes'?'principal':''}" data-a="agrupar" data-v="mes">Mensual</button></div>`
    + [...grupos].map(([titulo, l]) => `<p class="azul" style="margin:8px 0">${esc(titulo)} · ${l.length} ${l.length===1?'sesión':'sesiones'}</p>`
      + l.map(s => `<a class="tarjeta" style="display:block;color:inherit;text-decoration:none" href="#ver/${esc(s.id)}">
        <h3>${esc(s.diaNombre)}</h3><p class="sub">${esc(larga(s.fecha))}</p>
        <p class="sub">Ejercicios: ${s.ejercicios.length} · Series: ${s.ejercicios.reduce((n,e) => n+e.sets.length, 0)}</p></a>`).join('')).join('');
  },

  ver(id) {
    const s = sesiones.find(x => x.id === id);
    if (!s) return vistas.historial();
    return `<h2>${esc(s.diaNombre)}</h2><p class="sub" style="margin-bottom:10px">${esc(larga(s.fecha))}</p>`
    + s.ejercicios.map(e => {
      const a = anterior(e.ej, s.fin), dif = a ? +(maximo(e) - maximo(a)).toFixed(2) : null;
      return `<div class="tarjeta"><h3>${esc(e.nombre)}</h3><p>${series(e)}</p>
        ${a ? `<p class="sub">Antes (${esc(corta(a.fecha))}): ${series(a)}</p><p class="azul">Peso máximo: ${dif > 0 ? '+' : ''}${kg(dif)} kg</p>` : ''}
        ${e.obs ? `<p class="sub">📝 ${esc(e.obs)}</p>` : ''}</div>`;
    }).join('')
    + (s.notas ? `<div class="tarjeta">📝 ${esc(s.notas)}</div>` : '')
    + `<button class="peligro ancho" data-a="borrar-sesion" data-id="${esc(s.id)}">Borrar esta sesión</button>`;
  },

  progreso() {
    const ids = [...new Set([...GRAFICOS_PRINCIPALES, ...sesiones.flatMap(s => s.ejercicios.map(e => e.ej))])];
    const nombre = id => rutina.ejercicios[id]?.nombre || sesiones.flatMap(s => s.ejercicios).find(e => e.ej === id)?.nombre || id;
    if (!ids.includes(graficoEj)) graficoEj = ids[0];
    const puntos = ordenadas().sort((a,b) => a.fecha.localeCompare(b.fecha)).flatMap(s => {
      const l = s.ejercicios.filter(e => e.ej === graficoEj);
      return l.length ? [{ fecha: s.fecha, v: Math.max(...l.map(maximo)) }] : [];
    });
    const semanas = [...Array(8)].map((_, i) => { const f = lunes(new Date()); f.setDate(f.getDate() - 7*(7-i)); return { e: f.getDate()+'/'+(f.getMonth()+1), v: semana(f).length }; });
    const meses = [...Array(6)].map((_, i) => { const h = new Date(), f = new Date(h.getFullYear(), h.getMonth()-5+i, 1); return { e: f.toLocaleDateString('es-UY', { month:'short' }), v: sesiones.filter(s => s.fecha.slice(0,7) === iso(f).slice(0,7)).length }; });
    return `<h2>Progreso</h2>
    <div class="tarjeta"><h3>Evolución de cargas</h3>
      <label>Ejercicio<select data-c="grafico">${ids.map(i => `<option value="${esc(i)}" ${i===graficoEj?'selected':''}>${esc(nombre(i))}</option>`).join('')}</select></label>
      ${puntos.length ? lineas(puntos) + `<p class="sub">Peso máximo por sesión (kg)</p><table><tr><th>Fecha</th><th>Peso máximo</th></tr>${[...puntos].reverse().slice(0,10).map(p => `<tr><td>${esc(corta(p.fecha))} ${aFecha(p.fecha).getFullYear()}</td><td>${kg(p.v)} kg</td></tr>`).join('')}</table>` : '<p class="sub" style="margin-top:10px">Sin datos todavía para este ejercicio.</p>'}
    </div>
    <div class="tarjeta"><h3>Sesiones por semana</h3>${barras(semanas)}</div>
    <div class="tarjeta"><h3>Sesiones por mes</h3>${barras(meses)}</div>
    <div class="tarjeta"><div class="num">${sesiones.length}</div><p class="sub">Sesiones completadas en total</p></div>`;
  },

  editar(id) {
    const d = rutina.dias.find(x => x.id === id);
    if (!d) return vistas.rutina();
    return `<h2>Editar ${numeroDia(d)}</h2>
    <div class="tarjeta"><label style="margin:0">Nombre del día<input data-c="dia-nombre" data-d="${esc(d.id)}" value="${esc(d.nombre)}"></label>
      <label class="fila"><input type="checkbox" data-c="dia-opcional" data-d="${esc(d.id)}" ${d.opcional?'checked':''}> Día opcional</label></div>`
    + d.items.map((it, i) => { const e = rutina.ejercicios[it.ej], at = `data-d="${esc(d.id)}" data-i="${i}"`;
      return `<div class="tarjeta"><h3>${esc(e.nombre)}</h3><p class="sub">${esc(e.grupo)}</p>
        <div class="grilla" style="grid-template-columns:1fr 1fr 1fr;gap:8px;margin:0">
          <label>Series<input type="number" min="1" max="12" data-c="it-series" ${at} value="${+it.series}"></label>
          <label>Reps<input data-c="it-reps" ${at} value="${esc(it.reps)}"></label>
          <label>Descanso (s)<input type="number" min="0" max="600" data-c="it-descanso" ${at} value="${+e.descanso}"></label></div>
        <div class="fila" style="margin-top:8px"><a class="boton" href="#elegir/cambiar/${esc(d.id)}/${i}">🔁 Cambiar</a><a class="boton" href="#ficha/${esc(it.ej)}/${esc(d.id)}/x">✏️ Editar</a>
          <button data-a="subir" ${at}>↑</button><button data-a="bajar" ${at}>↓</button><button class="peligro" data-a="quitar" ${at}>Quitar</button></div></div>`; }).join('')
    + `<a class="boton principal ancho" href="#elegir/agregar/${esc(d.id)}/x">+ Agregar ejercicio</a>
    <a class="boton ancho" href="#rutina">Listo</a>`;
  },

  ajustes() {
    return `<h2>Ajustes</h2>
    <div class="tarjeta"><h3>Entrenamiento</h3>
      <label>Sesiones por semana (meta)<input type="number" min="1" max="7" data-c="meta" value="${+ajustes.meta}"></label>
      <label>Descanso fijo en segundos (0 = el de cada ejercicio)<input type="number" min="0" max="600" data-c="descanso" value="${+ajustes.descanso}"></label>
      <label class="fila"><input type="checkbox" data-c="auto" ${ajustes.auto?'checked':''}> Iniciar el descanso al marcar una serie</label></div>
    <div class="tarjeta"><h3>Mis datos</h3><p class="sub">Se guardan solo en este dispositivo. Hacé una copia cada tanto.</p>
      <button class="ancho" data-a="csv">Exportar registros (CSV)</button>
      <button class="ancho" data-a="respaldo">Descargar copia de seguridad (JSON)</button>
      <label>Restaurar copia de seguridad<input type="file" data-c="restaurar" accept=".json,application/json"></label>
      <button class="ancho" data-a="original">Volver a mi rutina inicial</button></div>
    <div class="tarjeta"><h3>Instalar en Android</h3>
      <ol style="padding-left:20px;margin-top:8px"><li>Abrí esta página en <b>Chrome</b> (dirección que empiece con https).</li><li>Tocá el menú <b>⋮</b> arriba a la derecha.</li><li>Elegí <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.</li><li>Confirmá. Queda con su ícono y funciona sin internet.</li></ol></div>`;
  },
};

function fotos(id) {
  const propia = rutina.ejercicios[id]?.foto, src = propia || FOTOS[id] || rutina.ejercicios[id]?.fotos?.[0];
  return src ? `<div class="foto"><img src="${esc(src)}" alt="${esc(rutina.ejercicios[id]?.nombre || '')}" loading="lazy">${!propia && FOTOS[id] ? '<p><span>Inicio</span><span>Final</span></p>' : ''}</div>` : '';
}
const series = e => e.sets.map(s => `${kg(+s.peso)} kg × ${+s.reps}`).join(' · ');

function lista(actual) {
  const limpio = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const l = Object.entries(rutina.ejercicios).filter(([id, e]) => id !== actual && (!filtro || musculo(id) === filtro) && limpio(e.nombre).includes(limpio(busqueda)));
  return l.map(([id, e]) => `<div class="tarjeta"><h3>${esc(e.nombre)}</h3><p class="sub">${esc(e.grupo)}</p>${fotos(id)}<button class="principal ancho" data-a="elegido" data-id="${esc(id)}">Elegir</button></div>`).join('') || '<p class="sub">No hay ejercicios con ese filtro.</p>';
}
// Cambia un ejercicio solo en la sesión de hoy, conservando las series.
function cambiarEnSesion(i, id) {
  const viejo = borrador.ejercicios[i], e = rutina.ejercicios[id], a = anterior(id);
  const nuevo = { ej: id, nombre: e.nombre, grupo: e.grupo, descanso: e.descanso, reps: viejo.reps, obs: '',
    sets: viejo.sets.map((_, j) => ({ peso: a ? kg((a.sets[j] || a.sets.at(-1)).peso) : '', reps: '', hecha: false })) };
  // Las series ya hechas no se pierden: el ejercicio viejo queda y el nuevo va debajo.
  const hechas = viejo.sets.filter(s => s.hecha);
  if (hechas.length) { viejo.sets = hechas; nuevo.sets = nuevo.sets.slice(hechas.length); if (!nuevo.sets.length) nuevo.sets = [{ peso:'', reps:'', hecha:false }]; borrador.ejercicios.splice(+i + 1, 0, nuevo); }
  else borrador.ejercicios[i] = nuevo;
}

function lineas(p) {
  const min = Math.min(...p.map(x => x.v)), max = Math.max(...p.map(x => x.v));
  const bajo = Math.max(0, min - (max-min || 10)*.2), alto = max + (max-min || 10)*.2;
  const x = i => p.length === 1 ? 180 : 40 + i*300/(p.length-1), y = v => 150 - (v-bajo)/(alto-bajo)*130;
  return `<svg class="grafico" viewBox="0 0 360 175" role="img" aria-label="Evolución del peso máximo">
    ${[min, max].map(v => `<line x1="36" x2="350" y1="${y(v)}" y2="${y(v)}" stroke="#2c313a"/><text x="0" y="${y(v)+4}">${kg(v)}</text>`).join('')}
    <polyline fill="none" stroke="#1e8bff" stroke-width="3" points="${p.map((q,i) => x(i)+','+y(q.v)).join(' ')}"/>
    ${p.map((q,i) => `<circle cx="${x(i)}" cy="${y(q.v)}" r="4" fill="#1e8bff"/>`).join('')}
    <text x="36" y="170">${esc(corta(p[0].fecha))}</text><text x="350" y="170" text-anchor="end">${esc(corta(p.at(-1).fecha))}</text></svg>`;
}
function barras(d) {
  const max = Math.max(1, ...d.map(x => x.v)), a = 340/d.length;
  return `<svg class="grafico" viewBox="0 0 340 140">${d.map((q,i) => { const h = q.v/max*90; return `<rect x="${i*a+6}" y="${110-h}" width="${a-12}" height="${h}" rx="3" fill="#1e8bff"/><text x="${i*a+a/2}" y="${104-h}" text-anchor="middle">${q.v}</text><text x="${i*a+a/2}" y="130" text-anchor="middle">${esc(q.e)}</text>`; }).join('')}</svg>`;
}

/* ---------- navegación ---------- */
function pintar(arriba = false) {
  const [v, ...args] = location.hash.slice(1).split('/');
  const nombre = vistas[v] ? v : 'inicio';
  const y = scrollY;
  $('#vista').innerHTML = vistas[nombre](...args);
  const menu = { sesion:'rutina', dia:'rutina', editar:'rutina', elegir:'rutina', ficha:'rutina', ver:'historial' }[nombre] || nombre;
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('activo', a.hash === '#' + menu));
  scrollTo(0, arriba ? 0 : y);
}
addEventListener('hashchange', () => {
  // Al entrar a elegir un ejercicio, se filtra por el músculo del actual.
  const [v, modo, diaId, i] = location.hash.slice(1).split('/');
  if (v === 'elegir') {
    const actual = modo === 'sesion' ? borrador?.ejercicios[i]?.ej : rutina.dias.find(x => x.id === diaId)?.items[i]?.ej;
    filtro = actual && MUSCULOS.includes(musculo(actual)) ? musculo(actual) : ''; busqueda = '';
  }
  pintar(true);
});

let tAviso;
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2800); }
const guardarBorrador = () => guardar('borrador', borrador).catch(() => avisar('No se pudo guardar. Revisá el espacio del teléfono.'));
const guardarRutina = () => guardar('rutina', rutina);

/* ---------- temporizador ---------- */
let finDescanso = 0, reloj, audio;
function descansar(s) {
  s = ajustes.descanso > 0 ? ajustes.descanso : s;
  if (!s) return;
  try { audio ||= new AudioContext(); audio.resume(); } catch {}
  finDescanso = Date.now() + s*1000;
  $('#timer').hidden = false; clearInterval(reloj); reloj = setInterval(tic, 250); tic();
}
function tic() {
  const r = Math.ceil((finDescanso - Date.now())/1000);
  if (r <= 0) {
    pararDescanso(); avisar('¡Descanso terminado!'); navigator.vibrate?.([300,100,300]);
    try { const o = audio.createOscillator(); o.frequency.value = 880; o.connect(audio.destination); o.start(); o.stop(audio.currentTime + .5); } catch {}
    return;
  }
  $('#t-num').textContent = `${Math.floor(r/60)}:${String(r%60).padStart(2,'0')}`;
}
function pararDescanso() { clearInterval(reloj); $('#timer').hidden = true; }

/* ---------- acciones ---------- */
function empezar(diaId) {
  if (borrador) { if (borrador.diaId !== diaId) avisar('Primero finalizá o descartá la sesión en curso'); location.hash = 'sesion'; return; }
  const d = rutina.dias.find(x => x.id === diaId);
  if (!d.items.length) return avisar('Este día no tiene ejercicios');
  borrador = { id: 's' + Date.now(), fecha: iso(new Date()), diaId, diaNombre: `${numeroDia(d)} · ${d.nombre}`, notas: '',
    ejercicios: d.items.map(it => {
      const e = rutina.ejercicios[it.ej], a = anterior(it.ej);
      return { ej: it.ej, nombre: e.nombre, grupo: e.grupo, descanso: e.descanso, reps: it.reps, obs: '',
        sets: [...Array(+it.series)].map((_, j) => ({ peso: a ? kg((a.sets[j] || a.sets.at(-1)).peso) : '', reps: '', hecha: false })) };
    }) };
  guardarBorrador(); location.hash = 'sesion';
}

async function finalizar() {
  const ejercicios = borrador.ejercicios.map(e => ({ ej: e.ej, nombre: e.nombre, grupo: e.grupo, obs: e.obs,
    sets: e.sets.filter(s => s.hecha).map(s => ({ peso: num(s.peso) ?? 0, reps: num(s.reps) })) })).filter(e => e.sets.length);
  if (!ejercicios.length) return avisar('Marcá al menos una serie para guardar la sesión');
  const faltan = borrador.ejercicios.flatMap(e => e.sets).filter(s => !s.hecha).length;
  if (faltan && !confirm(`Quedan ${faltan} series sin marcar y no se van a guardar. ¿Finalizar?`)) return;
  const s = { id: borrador.id, fecha: borrador.fecha, fin: aFecha(borrador.fecha).setHours(0,0,0,0) + (Date.now() - new Date().setHours(0,0,0,0)),
    diaId: borrador.diaId, diaNombre: borrador.diaNombre, notas: borrador.notas, ejercicios };
  try { await guardarSesion(s); } catch { return avisar('No se pudo guardar la sesión'); }
  await borrar('borrador'); sesiones.push(s); borrador = null; pararDescanso(); avisar('Sesión guardada 💪'); location.hash = 'inicio';
}

function bajarArchivo(nombre, texto, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exportarCSV() {
  if (!sesiones.length) return avisar('Todavía no hay registros');
  const celda = v => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const filas = [['Fecha','Día','Ejercicio','Serie','Peso (kg)','Repeticiones','Observaciones ejercicio','Observaciones sesión']];
  for (const s of ordenadas()) for (const e of s.ejercicios) e.sets.forEach((x, i) => filas.push([s.fecha, s.diaNombre, e.nombre, i+1, kg(x.peso), x.reps, e.obs, s.notas]));
  bajarArchivo(`entrenamientos-${iso(new Date())}.csv`, '\ufeff' + filas.map(f => f.map(celda).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
}

function validar(d) {
  const texto = v => typeof v === 'string';
  const ok = d?.app === 'mi-entrenamiento' && Array.isArray(d.sesiones) && d.ajustes && d.rutina?.ejercicios && Array.isArray(d.rutina.dias) && d.rutina.dias.some(x => !x.opcional)
    && d.rutina.dias.every(x => texto(x.id) && Array.isArray(x.items) && x.items.every(i => d.rutina.ejercicios[i.ej] && i.series >= 1 && i.series <= 12))
    && d.sesiones.every(s => texto(s.id) && /^\d{4}-\d{2}-\d{2}$/.test(s.fecha) && isFinite(s.fin) && Array.isArray(s.ejercicios)
      && s.ejercicios.every(e => texto(e.ej) && Array.isArray(e.sets) && e.sets.length && e.sets.every(x => isFinite(x.peso) && isFinite(x.reps))))
    && (!d.borrador || (/^\d{4}-\d{2}-\d{2}$/.test(d.borrador.fecha) && Array.isArray(d.borrador.ejercicios) && d.borrador.ejercicios.every(e => Array.isArray(e.sets))));
  if (!ok) throw new Error('archivo no válido');
}
async function restaurar(archivo) {
  try {
    const d = JSON.parse(await archivo.text()); validar(d);
    if (!confirm(`Se van a reemplazar tus datos actuales por la copia (${d.sesiones.length} sesiones). ¿Continuar?`)) return;
    // Una sola transacción: o se restaura todo, o no cambia nada.
    await tx(['kv','sesiones'], 'readwrite', t => {
      const k = t.objectStore('kv'), s = t.objectStore('sesiones');
      s.clear(); d.sesiones.forEach(x => s.put(x));
      k.clear(); k.put(d.rutina, 'rutina'); k.put(d.ajustes, 'ajustes'); if (d.borrador) k.put(d.borrador, 'borrador');
    });
    rutina = actualizar(d.rutina); await guardarRutina(); ajustes = d.ajustes; sesiones = d.sesiones; borrador = d.borrador || null;
    avisar('Copia restaurada'); pintar();
  } catch { avisar('No se pudo restaurar: el archivo no es una copia válida'); }
}

const reducirFoto = f => new Promise((ok, mal) => {
  const img = new Image();
  img.onload = () => { const k = Math.min(1, 640/Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width*k; c.height = img.height*k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', .8)); };
  img.onerror = mal; img.src = URL.createObjectURL(f);
});

addEventListener('click', async ev => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const { a, i, s, d, v, id } = b.dataset;
  const dia = d && rutina.dias.find(x => x.id === d);
  if (a === 'empezar') empezar(d);
  else if (a === 'mas-serie') { const l = borrador.ejercicios[i].sets; l.push({ peso: l.at(-1)?.peso ?? '', reps: '', hecha: false }); guardarBorrador(); pintar(); }
  else if (a === 'menos-serie') { const l = borrador.ejercicios[i].sets; if (l.length > 1 && (!l.at(-1).hecha || confirm('¿Quitar una serie ya marcada?'))) { l.pop(); guardarBorrador(); pintar(); } }
  else if (a === 'descansar') descansar(+s);
  else if (a === 't-mas') { finDescanso += s*1000; tic(); }
  else if (a === 't-fin') pararDescanso();
  else if (a === 'finalizar') { b.disabled = true; await finalizar(); b.disabled = false; }
  else if (a === 'descartar') { if (confirm('¿Descartar esta sesión? Se pierde lo anotado.')) { borrador = null; await borrar('borrador'); pararDescanso(); location.hash = 'inicio'; } }
  else if (a === 'agrupar') { agrupar = v; pintar(); }
  else if (a === 'borrar-sesion') { if (confirm('¿Borrar esta sesión para siempre?')) { await borrarSesion(id); sesiones = sesiones.filter(x => x.id !== id); location.hash = 'historial'; } }
  else if (a === 'quitar') { if (confirm('¿Quitar el ejercicio de este día? El historial se conserva.')) { dia.items.splice(+i, 1); guardarRutina(); pintar(); } }
  else if (a === 'subir' || a === 'bajar') { const j = +i + (a === 'subir' ? -1 : 1); if (dia.items[j]) { [dia.items[+i], dia.items[j]] = [dia.items[j], dia.items[+i]]; guardarRutina(); pintar(); } }
  else if (a === 'csv') exportarCSV();
  else if (a === 'elegido') {
    const [, modo, diaId, k] = location.hash.slice(1).split('/');
    const dd = rutina.dias.find(x => x.id === diaId);
    if (modo === 'sesion') { cambiarEnSesion(+k, id); await guardarBorrador(); location.hash = 'sesion'; }
    else {
      if (modo === 'cambiar') dd.items[k].ej = id; else dd.items.push({ ej: id, series: 3, reps: '10–12' });
      await guardarRutina(); location.hash = 'editar/' + diaId;
    }
    avisar('Listo');
  }
  else if (a === 'nuevo-dia') { const n = { id: 'n' + Date.now(), nombre: 'Día nuevo', opcional: false, items: [] }; rutina.dias.push(n); await guardarRutina(); location.hash = 'editar/' + n.id; }
  else if (a === 'dia-subir' || a === 'dia-bajar') { const k = +i, j = k + (a === 'dia-subir' ? -1 : 1); if (rutina.dias[j]) { [rutina.dias[k], rutina.dias[j]] = [rutina.dias[j], rutina.dias[k]]; guardarRutina(); pintar(); } }
  else if (a === 'borrar-dia') {
    if (!rutina.dias.some((x, k) => k !== +i && !x.opcional)) return avisar('Tiene que quedar al menos un día no opcional');
    if (confirm('¿Borrar este día? El historial se conserva.')) { rutina.dias.splice(+i, 1); guardarRutina(); pintar(); }
  }
  else if (a === 'copiar-rutina') { rutina.otras.push({ nombre: rutina.nombre, dias: copia(rutina.dias) }); rutina.nombre = 'Rutina nueva'; await guardarRutina(); pintar(); avisar('Copia creada: ahora editás la nueva'); }
  else if (a === 'usar-rutina') { const n = rutina.otras[i]; rutina.otras[i] = { nombre: rutina.nombre, dias: rutina.dias }; rutina.nombre = n.nombre; rutina.dias = n.dias; await guardarRutina(); pintar(); avisar('Usando: ' + n.nombre); }
  else if (a === 'borrar-rutina') { if (confirm('¿Borrar esta rutina? El historial se conserva.')) { rutina.otras.splice(+i, 1); guardarRutina(); pintar(); } }
  else if (a === 'respaldo') bajarArchivo(`copia-mi-entrenamiento-${iso(new Date())}.json`, JSON.stringify({ app:'mi-entrenamiento', version:1, rutina, ajustes, sesiones, borrador }), 'application/json');
  else if (a === 'original') { if (confirm('¿Volver a la rutina original? Tu historial no se borra.')) { rutina.dias = copia(RUTINA_NUEVA); await guardarRutina(); avisar('Rutina restablecida'); } }
});

// Lo que se escribe en la sesión se guarda en cada tecla.
addEventListener('input', ev => {
  const t = ev.target, { c, i, j } = t.dataset;
  if (c === 'buscar') {
    busqueda = t.value;
    const [, modo, diaId, k] = location.hash.slice(1).split('/');
    $('#lista').innerHTML = lista(modo === 'sesion' ? borrador?.ejercicios[k]?.ej : rutina.dias.find(x => x.id === diaId)?.items[k]?.ej);
    return;
  }
  if (!borrador) return;
  if (c === 'peso' || c === 'reps') borrador.ejercicios[i].sets[j][c] = t.value;
  else if (c === 'obs') borrador.ejercicios[i].obs = t.value;
  else if (c === 'notas') borrador.notas = t.value;
  else return;
  guardarBorrador();
});

addEventListener('change', ev => {
  const t = ev.target, { c, i, j, d } = t.dataset;
  const dia = d && rutina.dias.find(x => x.id === d);
  const entero = (min, max) => Math.min(max, Math.max(min, Math.round(+t.value || min)));
  if (c === 'hecha') {
    const e = borrador.ejercicios[i], s = e.sets[j];
    if (t.checked && !(num(s.reps) > 0)) { t.checked = false; return avisar('Anotá las repeticiones antes de marcar la serie'); }
    if (t.checked && s.peso !== '' && num(s.peso) === null) { t.checked = false; return avisar('Revisá el peso'); }
    s.hecha = t.checked; t.closest('.serie').classList.toggle('hecha', t.checked); guardarBorrador();
    if (t.checked && ajustes.auto) descansar(e.descanso);
  }
  // Si se edita una serie marcada y queda sin repeticiones válidas, se desmarca.
  else if ((c === 'reps' && !(num(t.value) > 0)) || (c === 'peso' && t.value !== '' && num(t.value) === null)) {
    const s = borrador.ejercicios[i].sets[j];
    if (s.hecha) { s.hecha = false; guardarBorrador(); pintar(); avisar('Serie desmarcada: revisá el dato'); }
  }
  else if (c === 'fecha') { if (t.value && t.value <= iso(new Date())) { borrador.fecha = t.value; guardarBorrador(); } else t.value = borrador.fecha; }
  else if (c === 'grafico') { graficoEj = t.value; pintar(); }
  else if (c === 'meta' || c === 'descanso' || c === 'auto') {
    ajustes[c] = c === 'auto' ? t.checked : c === 'meta' ? entero(1,7) : entero(0,600); guardar('ajustes', ajustes); avisar('Guardado');
  }
  else if (c === 'filtro') { filtro = t.value; pintar(); }
  else if (c === 'rutina-nombre') { rutina.nombre = t.value.trim() || rutina.nombre; guardarRutina(); }
  else if (c === 'dia-opcional') {
    if (t.checked && !rutina.dias.some(x => x !== dia && !x.opcional)) { t.checked = false; return avisar('Tiene que quedar al menos un día no opcional'); }
    dia.opcional = t.checked; guardarRutina();
  }
  else if (c === 'dia-nombre') { dia.nombre = t.value.trim() || dia.nombre; guardarRutina(); }
  else if (c === 'it-series') { dia.items[i].series = entero(1,12); t.value = dia.items[i].series; guardarRutina(); }
  else if (c === 'it-reps') { dia.items[i].reps = t.value.trim() || dia.items[i].reps; guardarRutina(); }
  else if (c === 'it-descanso') { rutina.ejercicios[dia.items[i].ej].descanso = entero(0,600); guardarRutina(); }
  else if (c === 'restaurar' && t.files[0]) restaurar(t.files[0]);
});

addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target, datos = new FormData(f), { d: diaId, i } = f.dataset;
  let id = f.dataset.id;
  const nombre = datos.get('nombre').trim();
  if (!nombre) return avisar('Escribí el nombre del ejercicio');
  let foto;
  const archivo = datos.get('foto');
  if (archivo?.size) try { foto = await reducirFoto(archivo); } catch { return avisar('No se pudo leer la foto'); }
  const nuevo = id === 'nuevo';
  if (nuevo) id = 'x' + Date.now();
  rutina.ejercicios[id] = { ...rutina.ejercicios[id], nombre, grupo: datos.get('grupo'), descanso: Math.min(600, Math.max(0, Math.round(+datos.get('descanso') || 0))), ...(foto && { foto }) };
  const dia = rutina.dias.find(x => x.id === diaId);
  if (nuevo && dia) { if (i !== 'x' && dia.items[i]) dia.items[i].ej = id; else dia.items.push({ ej: id, series: 3, reps: '10–12' }); }
  await guardarRutina(); location.hash = 'editar/' + diaId; avisar('Guardado');
});

(async () => {
  try {
    await abrirDB();
    rutina = actualizar(await leer('rutina'));
    await guardarRutina();
    ajustes = await leer('ajustes') || { meta: 3, descanso: 0, auto: true };
    borrador = await leer('borrador') || null;
    sesiones = await leerSesiones();
    pintar();
    navigator.storage?.persist?.();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  } catch (e) {
    console.error(e);
    $('#vista').innerHTML = '<div class="tarjeta">No se pudo abrir el almacenamiento. Probá en Chrome, fuera del modo incógnito.</div>';
  }
})();
