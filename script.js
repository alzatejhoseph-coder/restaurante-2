const STORAGE_KEY = 'Reserva_de_Mesas';
const TOTAL_MESAS = 12;

function cargarReservas() {
    const s = localStorage.getItem(STORAGE_KEY);
    if (!s) return [];
    try {
        return JSON.parse(s);
    } catch (e) {
        return [];
    }
}

function guardarReservas(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

let reservas = cargarReservas();

function idCorto() {
    return Date.now().toString(36).slice(-6);
}

function formatearFechaHora(iso) {
    return new Date(iso).toLocaleString();
}

function renderMesas() {
    const cont = document.getElementById('tables');
    cont.innerHTML = '';

    for (let i = 1; i <= TOTAL_MESAS; i++) {
        const card = document.createElement('div');
        card.className = 'tableCard';

        const ahora = Date.now();
        const proxima = reservas
            .filter(r => r.table === i && new Date(r.datetime).getTime() >= ahora && r.status !== 'cancelada')
            .sort((a, b) => new Date(a.datetime) - new Date(b.datetime))[0];

        card.innerHTML = `
            <img src="mesas.jpg" alt="Mesa ${i}">
            <div class="tableName">Mesa ${i}</div>
            <div class="tabledesc">${proxima ? 'Reservada: ' + formatearFechaHora(proxima.datetime) : 'Libre'}</div>
            <button class="btn table-btn" data-table="${i}">${proxima ? 'Liberar' : 'Reservar'}</button>
        `;
        cont.appendChild(card);
    }

    document.querySelectorAll('.table-btn').forEach(b => {
        b.onclick = () => {
            const mesa = parseInt(b.getAttribute('data-table'), 10);
            const ahora = Date.now();
            const proxima = reservas
                .filter(r => r.table === mesa && new Date(r.datetime).getTime() >= ahora && r.status !== 'cancelada')
                .sort((a, b) => new Date(a.datetime) - new Date(b.datetime))[0];

                if (!proxima) {
                const nombre = prompt('Nombre del cliente:');
                if (!nombre) return alert('Reserva cancelada: falta el nombre.');

                const contacto = prompt('Contacto (celular):');
                if (!contacto) return alert('Reserva cancelada: falta el contacto.');

                const fecha = prompt('Fecha (formato YYYY-MM-DD):\nEj: 2025-09-30');
                if (!fecha) return alert('Reserva cancelada: falta la fecha.');

                const hora = prompt('Hora (formato HH:MM, 24h):\nEj: 18:30');
                if (!hora) return alert('Reserva cancelada: falta la hora.');

                const iso = fecha + 'T' + hora;
                if (isNaN(new Date(iso).getTime())) return alert('Fecha/Hora inválida. Intenta de nuevo.');

                const conflicto = reservas.some(r => r.table === mesa && r.datetime === iso && r.status !== 'cancelada');
                if (conflicto) return alert('Ya hay una reserva para esa fecha y hora.');

                const nueva = {
                    id: idCorto(),
                    name: nombre,
                    contact: contacto,  
                    datetime: iso,
                    table: mesa,
                    status: 'reservada',
                    created: new Date().toISOString()
                };
                reservas.push(nueva);
                guardarReservas(reservas);
                renderMesas();
                mostrarReporte();
                alert('Reserva rápida registrada');
            } else {
                if (!confirm(`¿Liberar la reserva ${formatearFechaHora(proxima.datetime)} para Mesa ${mesa}?`)) return;
                reservas = reservas.map(r => r.id === proxima.id ? { ...r, status: 'cancelada' } : r);
                guardarReservas(reservas);
                renderMesas();
                mostrarReporte();
                alert('Mesa liberada');
            }
        };
    });
}

// --- Crear reserva desde el formulario ---
function crearReservaDesdeFormulario(ev) {
    ev.preventDefault();
    const name = document.getElementById('name').value.trim();
    const contact = document.getElementById('contact').value.trim();
    const datetime = document.getElementById('datetime').value;
    const table = parseInt(document.getElementById('table').value, 10);

    if (!name || !datetime || isNaN(table)) return alert('Complete nombre, fecha/hora y número de mesa.');

    if (reservas.some(r => r.table === table && r.datetime === datetime && r.status !== 'cancelada')) {
        return alert('Conflicto: ya existe una reserva en esa mesa y hora.');
    }

    const nueva = {
        id: idCorto(),
        name,
        contact,
        datetime,
        table,
        status: 'reservada',
        created: new Date().toISOString()
    };
    reservas.push(nueva);
    guardarReservas(reservas);
    document.getElementById('formreservation').reset();
    renderMesas();
    mostrarReporte();
    alert('Reserva guardada exitosamente');
}

// --- Mostrar reporte ---
function mostrarReporte() {
    const area = document.getElementById('reportArea');
    area.innerHTML = '';

    const from = document.getElementById('fromDate').value;
    const to = document.getElementById('toDate').value;
    let lista = reservas.slice();
    if (from) lista = lista.filter(r => new Date(r.datetime) >= new Date(from + 'T00:00'));
    if (to) lista = lista.filter(r => new Date(r.datetime) <= new Date(to + 'T23:59:59'));

    if (lista.length === 0) {
        area.innerHTML = '<p style="color:#666">No hay reservas en el rango seleccionado.</p>';
        return;
    }

    lista.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
    lista.forEach(r => {
        const card = document.createElement('div');
        card.className = 'reportCard';
        card.innerHTML = `
            <h4>Mesa ${r.table} - ${r.id}</h4>
            <p><strong>Cliente:</strong> ${r.name}</p>
            <p><strong>Contacto:</strong> ${r.contact || '-'}</p>
            <p><strong>Fecha/Hora:</strong> ${formatearFechaHora(r.datetime)}</p>
            <p><strong>Estado:</strong> ${r.status}</p>
            <div style="margin-top:8px;">
                <button class="btn btn-cancel" data-id="${r.id}">Cancelar</button>
            </div>
        `;
        area.appendChild(card);
    });

    area.querySelectorAll('.btn-cancel').forEach(btn => {
    btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        if (!confirm('¿Eliminar esta reserva?')) return;
        reservas = reservas.filter(x => x.id !== id);  // <-- elimina en vez de marcar
        guardarReservas(reservas);
        mostrarReporte();
        renderMesas();
    };
});
}

// --- Generar CSV filtrado ---
function generarCSVFiltrado() {
    const from = document.getElementById('fromDate').value;
    const to = document.getElementById('toDate').value;
    let lista = reservas.slice();
    if (from) lista = lista.filter(r => new Date(r.datetime) >= new Date(from + 'T00:00'));
    if (to) lista = lista.filter(r => new Date(r.datetime) <= new Date(to + 'T23:59:59'));

    if (lista.length === 0) return '';

    const header = ['ID', 'Mesa', 'Cliente', 'Contacto', 'Fecha/Hora', 'Estado'];
    const lines = [header.join(',')];

    lista.forEach(r => {
        const row = [
            r.id,
            r.table,
            String(r.name).replace(/,/g, ''),
            String(r.contact || '').replace(/,/g, ''),
            new Date(r.datetime).toISOString(),
            r.status
        ];
        lines.push(row.map(c => `"${String(c)}"`).join(','));
    });

    return lines.join('\n');
}

// --- Descargar CSV ---
// Usa window.location para máxima compatibilidad con todos los navegadores
function descargarCSV(texto, filename) {
    if (!texto) {
        alert('No hay datos para descargar.');
        return;
    }

    // Agrega BOM para que Excel reconozca UTF-8 correctamente
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + texto], { type: 'text/csv;charset=utf-8;' });

    // Intento 1: usando msSaveBlob (Internet Explorer / Edge antiguo)
    if (window.navigator && window.navigator.msSaveBlob) {
        window.navigator.msSaveBlob(blob, filename);
        return;
    }

    // Intento 2: método estándar con <a> insertado en el DOM
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();

    // Espera antes de limpiar para que el navegador procese la descarga
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 200);
}

// --- Previsualización de CSV ---
function previsualizarCSV() {
    const csv = generarCSVFiltrado();
    const preview = document.getElementById('csvPreview');
    const csvText = document.getElementById('csvText');
    const csvList = document.getElementById('csvList');

    csvList.innerHTML = '';

    if (!csv) {
        csvText.textContent = 'No hay datos para mostrar.';
        preview.classList.remove('hidden');
        return;
    }

    const lines = csv.split('\n').slice(1); // omitir encabezado
    lines.forEach(l => {
        if (!l.trim()) return;
        const cols = l.split('","').map(t => t.replace(/^"|"$/g, ''));
        const div = document.createElement('div');
        div.style.padding = '6px';
        div.style.borderBottom = '1px solid #f0e6d0';
        div.innerHTML = `<strong>Mesa ${cols[1]}</strong> - ${cols[2]} <span style="font-size:12px;color:#666;margin-left:8px;">${cols[4]}</span>`;
        csvList.appendChild(div);
    });

    csvText.textContent = csv;
    preview.classList.remove('hidden');

    document.getElementById('btnDownloadFromPreview').onclick = () => {
        descargarCSV(csv, 'reservas_preview.csv');
    };
}

// --- Inicialización y Eventos ---
document.addEventListener('DOMContentLoaded', () => {
    renderMesas();
    mostrarReporte();

    document.getElementById('formreservation').addEventListener('submit', crearReservaDesdeFormulario);
    document.getElementById('clearBtn').addEventListener('click', () => document.getElementById('formReservation').reset());

    document.getElementById('btnShowReport').addEventListener('click', mostrarReporte);
    document.getElementById('btnPreviewCsv').addEventListener('click', previsualizarCSV);

    document.getElementById('btnExportCsv').addEventListener('click', () => {
        const csv = generarCSVFiltrado();
        if (!csv) return alert('No hay datos para exportar.');
        descargarCSV(csv, 'reservas_export.csv');
    });

    document.getElementById('btnClosePreview').addEventListener('click', () => {
        document.getElementById('csvPreview').classList.add('hidden');
    });
});