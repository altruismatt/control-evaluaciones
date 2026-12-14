export function createSampleDataset() {
  const competencias = [
    'Construcción de Software Integrador con Tecnologías Orientadas a Servicios',
    'Diseño de Interfaces Web Responsivas y Accesibilidad',
    'Gestión de Bases de Datos Relacionales y SQL',
    'Calidad de Software, Pruebas Unitarias y Automatización',
    'Inglés Técnico B1 para Entornos Tecnológicos',
    'Ética y Cultura de Paz en el Ámbito Laboral',
  ]

  const learners = [
    {
      documento: '1023456789',
      nombre: 'Camila Andrea Rodríguez Martínez',
      pendingIndexes: [0, 1, 2, 3, 4], // Crítico: 5 competencias pendientes
    },
    {
      documento: '1045982311',
      nombre: 'Santiago Felipe Gómez Herrera',
      pendingIndexes: [0, 2, 3, 4], // Crítico: 4 competencias pendientes
    },
    {
      documento: '1098234512',
      nombre: 'Valentina Sofía Castro Peña',
      pendingIndexes: [1, 3],
    },
    {
      documento: '1014789654',
      nombre: 'Mateo Alejandro Vargas Quintero',
      pendingIndexes: [0, 1, 2, 3], // Crítico: 4 competencias pendientes
    },
    {
      documento: '1032654987',
      nombre: 'Laura Daniela Moreno Rojas',
      pendingIndexes: [2],
    },
    {
      documento: '1075123890',
      nombre: 'Juan Sebastián Torres Mendoza',
      pendingIndexes: [0, 4],
    },
    {
      documento: '1053987412',
      nombre: 'Mariana Isabel Díaz Ospina',
      pendingIndexes: [], // Todo al día
    },
    {
      documento: '1088456123',
      nombre: 'Andrés Camilo Ramírez López',
      pendingIndexes: [1, 2, 5],
    },
    {
      documento: '1065741852',
      nombre: 'Paula Alejandra Sánchez Cruz',
      pendingIndexes: [0, 3],
    },
    {
      documento: '1007894561',
      nombre: 'Nicolás David Morales Pineda',
      pendingIndexes: [2, 4, 5],
    },
  ]

  const rows = []
  for (const learner of learners) {
    competencias.forEach((comp, idx) => {
      const isPending = learner.pendingIndexes.includes(idx)
      let estado = 'APROBADO'
      if (isPending) {
        estado = 'POR EVALUAR'
      } else if (idx === 5 && learner.documento.endsWith('2')) {
        estado = 'NO APROBADO'
      }

      rows.push({
        documento: learner.documento,
        nombre_aprendiz: learner.nombre,
        competencia: comp,
        resultado_aprendizaje: `RA${idx + 1}: Aplicar estándares y evidencias de ${comp.split(' ').slice(0, 4).join(' ')}`,
        estado_evaluacion: estado,
      })
    })
  }

  return {
    numeroFicha: '2847520',
    programa: 'Análisis y Desarrollo de Software (ADSO)',
    evaluaciones: rows,
  }
}
