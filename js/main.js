window.addEventListener('DOMContentLoaded', () => {
  let baseClientes = []
  const CLAVE_TURNOS = "turnosDelCliente"

  function obtenerTurnosDesdeStorage(dni) {
    try {
      const turnosGuardados = JSON.parse(localStorage.getItem(CLAVE_TURNOS)) || []
      const resultado = []
      turnosGuardados.forEach(turno => {
        if (turno.dni === dni) resultado.push(turno)
      })
      return resultado
    } catch {
      return []
    }
  }

  function guardarTurno(turno) {
    try {
      const turnosGuardados = JSON.parse(localStorage.getItem(CLAVE_TURNOS)) || []
      turnosGuardados.push(turno)
      localStorage.setItem(CLAVE_TURNOS, JSON.stringify(turnosGuardados))
    } catch {}
  }

  // local

  function obtenerClientesStorage() {
    try {
      return JSON.parse(localStorage.getItem('clientesRegistrados')) || []
    } catch {
      return []
    }
  }

  function guardarClienteEnStorage(cliente) {
    try {
      const clientesGuardados = obtenerClientesStorage()
      clientesGuardados.push(cliente)
      localStorage.setItem('clientesRegistrados', JSON.stringify(clientesGuardados))
      baseClientes.push(cliente) // Actualizo lista en memoria
    } catch {}
  }

  // V DOM

  const loginForm = document.getElementById('login-form')
  const dniInput = document.getElementById('dni-input')
  const mensajeLogin = document.getElementById('mensaje-login')
  const menuSection = document.getElementById('menu-section')
  const bienvenida = document.getElementById('bienvenida')
  const contenidoMenu = document.getElementById('contenido-menu')

  const btnSolicitarTurno = document.getElementById('btn-turno')
  const btnVerTurnos = document.getElementById('btn-ver-turnos')
  const btnSalir = document.getElementById('btn-salir')

  // Reg var

  const btnMostrarRegistro = document.getElementById('btn-mostrar-registro')
  const formRegistro = document.getElementById('form-registro')

  let clienteActual = null

  // clientes JSON - local

  fetch('./clientes.json')
    .then(response => response.json())
    .then(data => {
      const clientesGuardados = obtenerClientesStorage()
      baseClientes = data.concat(clientesGuardados)
      habilitarEventos()
    })
    .catch(() => {
      mensajeLogin.textContent = 'Error al cargar la base de clientes. Intente más tarde.'
    })

  function habilitarEventos() {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault()
      const dni = parseInt(dniInput.value)
      const clienteEncontrado = baseClientes.find(c => c.documento === dni)

      if (clienteEncontrado) {
        clienteActual = clienteEncontrado
        mensajeLogin.textContent = ''
        document.getElementById('login-section').style.display = 'none'
        menuSection.style.display = 'block'
        bienvenida.textContent = `Bienvenido/a: ${clienteActual.nombre} ${clienteActual.apellido}`
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Usted no es cliente, deberá registrarse abajo.'
        })
      }
    })

    btnSolicitarTurno.addEventListener('click', () => {
      contenidoMenu.innerHTML = `
        <h3 class="mb-3">Solicitar Turno</h3>
        <form id="form-turno" class="card p-3 shadow-sm">
          <div class="mb-3">
            <label for="especialidad" class="form-label">Especialidad:</label>
            <select id="especialidad" class="form-select" required>
              <option value="">Seleccioná</option>
              <option value="Clínico">Clínico</option>
              <option value="Cardiología">Cardiología</option>
              <option value="Dermatología">Dermatología</option>
            </select>
          </div>
          <div class="mb-3">
            <label for="fecha" class="form-label">Fecha:</label>
            <input type="date" id="fecha" class="form-control" required>
          </div>
          <div class="mb-3">
            <label for="hora" class="form-label">Hora:</label>
            <input type="time" id="hora" class="form-control" required>
          </div>
          <button type="submit" class="btn btn-success w-100">Confirmar Turno</button>
        </form>
      `
      const formTurno = document.getElementById('form-turno')
      formTurno.addEventListener('submit', (e) => {
        e.preventDefault()

        const especialidad = document.getElementById('especialidad').value
        const fecha = document.getElementById('fecha').value
        const hora = document.getElementById('hora').value

        // fecha - hora
        const hoy = new Date()
        const fechaTurno = new Date(fecha + 'T' + hora)

        if (fechaTurno < hoy) {
          Swal.fire({
            icon: 'error',
            title: 'Fecha inválida',
            text: 'No puede seleccionar una fecha u hora pasada.'
          })
          return
        }

        const horaNum = parseInt(hora.split(':')[0])
        if (horaNum < 8 || horaNum > 18) {
          Swal.fire({
            icon: 'error',
            title: 'Hora inválida',
            text: 'El horario de atención es de 08:00 a 18:00 hs.'
          })
          return
        }

        const nuevoTurno = {
          dni: clienteActual.documento,
          nombre: clienteActual.nombre,
          especialidad,
          fecha,
          hora,
        }
        guardarTurno(nuevoTurno)
        Swal.fire({
          icon: 'success',
          title: 'Turno Confirmado',
          html: `Turno para <b>${especialidad}</b> el día <b>${fecha}</b> a las <b>${hora}</b>.`
        }).then(() => {
          contenidoMenu.innerHTML = ''
        })
      })
    })

    btnVerTurnos.addEventListener('click', () => {
      const turnos = obtenerTurnosDesdeStorage(clienteActual.documento)

      if (turnos.length === 0) {
        contenidoMenu.innerHTML = '<p>No tiene turnos agendados.</p>'
      } else {
        let html = '<h3 class="mb-3">Mis Turnos</h3><ul class="list-group">'
        turnos.forEach((turno, index) => {
          html += `
            <li class="list-group-item d-flex justify-content-between align-items-center">
              ${turno.especialidad} - ${turno.fecha} a las ${turno.hora}
              <button class="btn btn-danger btn-sm btn-eliminar" data-index="${index}">Eliminar</button>
            </li>`
        })
        html += '</ul>'
        html += '<button id="btn-borrar-todos" class="btn btn-warning mt-3 w-100">Borrar todos mis turnos</button>'
        contenidoMenu.innerHTML = html

        const botonesEliminar = document.querySelectorAll('.btn-eliminar')
        botonesEliminar.forEach(btn => {
          btn.addEventListener('click', (e) => {
            const idx = parseInt(e.target.getAttribute('data-index'))
            eliminarTurno(idx)
          })
        })

        const btnBorrarTodos = document.getElementById('btn-borrar-todos')
        btnBorrarTodos.addEventListener('click', () => {
          Swal.fire({
            title: '¿Seguro que querés borrar todos tus turnos?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, borrar todos',
            cancelButtonText: 'Cancelar'
          }).then((result) => {
            if (result.isConfirmed) {
              borrarTodosTurnos()
              contenidoMenu.innerHTML = '<p>Todos los turnos fueron borrados.</p>'
            }
          })
        })
      }
    })

    btnSalir.addEventListener('click', () => {
      clienteActual = null
      document.getElementById('login-section').style.display = 'block'
      menuSection.style.display = 'none'
      dniInput.value = ''
      mensajeLogin.textContent = ''
      contenidoMenu.innerHTML = ''
    })

    // form

    btnMostrarRegistro.addEventListener('click', () => {
      formRegistro.style.display = formRegistro.style.display === 'none' ? 'block' : 'none'
    })

    formRegistro.addEventListener('submit', (e) => {
      e.preventDefault()

      const nombre = document.getElementById('nombre').value.trim()
      const apellido = document.getElementById('apellido').value.trim()
      const dni = parseInt(document.getElementById('dni-registro').value)
      const edad = parseInt(document.getElementById('edad').value)
      const tipo = document.getElementById('tipo').value

      if (!nombre || !apellido || !dni || !edad || !tipo) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Por favor completá todos los campos correctamente.'
        })
        return
      }

      // Verif dni

      const existeCliente = baseClientes.find(c => c.documento === dni) || obtenerClientesStorage().find(c => c.documento === dni)
      if (existeCliente) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'El DNI ya está registrado.'
        })
        return
      }

      const nuevoCliente = { nombre, apellido, documento: dni, edad, tipo }
      guardarClienteEnStorage(nuevoCliente)

      Swal.fire({
        icon: 'success',
        title: 'Registro exitoso',
        text: 'Ya podés ingresar con tu DNI en el login.'
      }).then(() => {
        formRegistro.reset()
        formRegistro.style.display = 'none'
      })
    })
  }

  // turno ind

  function eliminarTurno(indice) {
    try {
      const turnosGuardados = JSON.parse(localStorage.getItem(CLAVE_TURNOS)) || []
      let turnosCliente = turnosGuardados.filter(t => t.dni === clienteActual.documento)
      turnosCliente.splice(indice, 1)
      const otrosTurnos = turnosGuardados.filter(t => t.dni !== clienteActual.documento)
      const nuevoArray = otrosTurnos.concat(turnosCliente)
      localStorage.setItem(CLAVE_TURNOS, JSON.stringify(nuevoArray))

      Swal.fire({
        icon: 'success',
        title: 'Turno eliminado',
        timer: 1500,
        showConfirmButton: false
      })

      btnVerTurnos.click()
    } catch {}
  }

  // borrar
  
  function borrarTodosTurnos() {
    try {
      const turnosGuardados = JSON.parse(localStorage.getItem(CLAVE_TURNOS)) || []
      const otrosTurnos = turnosGuardados.filter(t => t.dni !== clienteActual.documento)
      localStorage.setItem(CLAVE_TURNOS, JSON.stringify(otrosTurnos))
    } catch {}
  }
})
