
export type QuestionType = 'scale' | 'text';
export type ScaleType = 'A' | 'B';

export interface Question {
  id: number;
  text: string;
  type: QuestionType;
  scaleType?: ScaleType;
  /** Only used in the Barreras block to distinguish risk factors from enablers */
  impact?: 'barrier' | 'facilitator';
}

export interface Subsection {
  id: string;
  title: string;
  questions: Question[];
}

export interface Block {
  id: string;
  title: string;
  subsections: Subsection[];
}

export const BLOCKS: Block[] = [
  {
    id: 'B',
    title: 'BLOQUE B: Capacidad y Expertise',
    subsections: [
      {
        id: 'B1',
        title: 'B1. Liderazgo y patrocinio del piloto',
        questions: [
          { id: 1, text: '¿Hay al menos una persona claramente responsable de liderar un piloto de IA enfocado en diseño de materiales y planeación de clase?', type: 'scale', scaleType: 'A' },
          { id: 2, text: '¿La coordinación/dirección tiene interés explícito en explorar el uso de IA para apoyar el trabajo docente?', type: 'scale', scaleType: 'A' },
          { id: 3, text: '¿Las autoridades académicas con las que se articula apoyarían un piloto de este tipo?', type: 'scale', scaleType: 'A' },
          { id: 4, text: 'Desde tu rol, ¿qué te haría sentir que este piloto está realmente respaldado por la Javeriana?', type: 'text' },
        ]
      },
      {
        id: 'B2',
        title: 'B2. Capacidades y experiencia del equipo',
        questions: [
          { id: 5, text: '¿El equipo maneja conceptos básicos sobre IA generativa (alcances, limitaciones y sesgos)?', type: 'scale', scaleType: 'A' },
          { id: 6, text: '¿Qué tan desarrollada está la experiencia del equipo acompañando a docentes en la adopción de herramientas de IA o tecnologías emergentes en su práctica pedagógica?', type: 'scale', scaleType: 'A' },
          { id: 7, text: '¿El equipo se siente capaz de traducir necesidades pedagógicas de los profesores en instrucciones (prompts) o usos concretos de IA para diseño de materiales?', type: 'scale', scaleType: 'A' },
          { id: 8, text: '¿Se ha trabajado antes en proyectos piloto o innovaciones educativas con tecnologías digitales en la universidad?', type: 'scale', scaleType: 'A' },
          { id: 9, text: 'Menciona un ejemplo de proyecto previo de la universidad donde se haya acompañado una innovación tecnológica con profesores.', type: 'text' },
        ]
      },
      {
        id: 'B3',
        title: 'B3. Disposición al cambio y cultura de experimentación',
        questions: [
          { id: 10, text: '¿El equipo ve con buenos ojos experimentar con IA como apoyo al diseño de materiales y planeación de clase?', type: 'scale', scaleType: 'A' },
          { id: 11, text: '¿Existe apertura para ajustar las formas de trabajo actuales si el piloto demuestra ser útil?', type: 'scale', scaleType: 'A' },
          { id: 12, text: '¿En la cultura de la dependencia está normalizado hacer pilotos pequeños, recoger evidencia y decidir con base en resultados?', type: 'scale', scaleType: 'A' },
          { id: 13, text: '¿Qué tipo de cambios en su forma de trabajo estarían dispuestos a probar durante este piloto de IA?', type: 'text' },
        ]
      },
      {
        id: 'B4',
        title: 'B4. Tiempo y recursos disponibles',
        questions: [
          { id: 14, text: '¿El equipo dispone de tiempo real (horas a la semana) para participar en un piloto de 4 a 6 semanas?', type: 'scale', scaleType: 'A' },
          { id: 15, text: '¿En qué medida sería posible asignar una persona o equipo pequeño para liderar y monitorear el piloto sin comprometer significativamente las operaciones habituales del área?', type: 'scale', scaleType: 'A' },
          { id: 16, text: '¿Se cuenta con espacios existentes (comunidades de práctica, comités formativos, talleres) para socializar y discutir el piloto con los profesores?', type: 'scale', scaleType: 'A' },
          { id: 17, text: '¿Qué limitaciones de tiempo o carga laboral en el calendario académico podrían dificultar la participación en el piloto?', type: 'text' },
        ]
      }
    ]
  },
  {
    id: 'C',
    title: 'BLOQUE C: Infraestructura y Prácticas de Uso',
    subsections: [
      {
        id: 'C1',
        title: 'C1. Herramientas digitales y plataformas existentes',
        questions: [
          { id: 18, text: '¿Se utilizan de manera habitual las plataformas digitales institucionales (Brightspace, Teams, etc.) para acompañar a los docentes?', type: 'scale', scaleType: 'A' },
          { id: 19, text: '¿Las plataformas actuales podrían servir como base para introducir una herramienta de IA (vía integraciones o uso en paralelo)?', type: 'scale', scaleType: 'A' },
          { id: 20, text: '¿El equipo está familiarizado con la gestión básica de usuarios, accesos y permisos en estas plataformas?', type: 'scale', scaleType: 'A' },
          { id: 21, text: 'Enumera las principales herramientas y plataformas digitales que usa la universidad hoy para apoyar a los docentes.', type: 'text' },
        ]
      },
      {
        id: 'C2',
        title: 'C2. Prácticas actuales de uso de IA',
        questions: [
          { id: 22, text: '¿Se han explorado, así sea de forma informal, herramientas de IA para redactar, resumir o proponer ideas para materiales docentes?', type: 'scale', scaleType: 'A' },
          { id: 23, text: '¿Qué tan frecuente o extendido es el uso autónomo de herramientas de IA generativa entre los docentes de tu unidad para preparar clases, actividades o rúbricas?', type: 'scale', scaleType: 'A' },
          { id: 24, text: '¿Se han recibido preguntas o solicitudes específicas de los docentes sobre cómo usar IA en su trabajo académico?', type: 'scale', scaleType: 'A' },
          { id: 25, text: 'Describe alguna situación reciente en la que la IA haya estado presente en las consultas o solicitudes de los profesores.', type: 'text' },
        ]
      },
      {
        id: 'C3',
        title: 'C3. Condiciones técnicas y de soporte',
        questions: [
          { id: 26, text: '¿Los participantes tienen acceso estable a equipos y conectividad institucional suficiente para probar herramientas de IA en su día a día?', type: 'scale', scaleType: 'A' },
          { id: 27, text: '¿Si se introduce una herramienta de IA, habría canales o personas capaces de brindar soporte básico (accesos, dudas técnicas)?', type: 'scale', scaleType: 'A' },
          { id: 28, text: '¿Existe claridad sobre los lineamientos institucionales de la Javeriana respecto al manejo de datos y qué restricciones tener con la IA (ej. datos sensibles de estudiantes)?', type: 'scale', scaleType: 'A' },
          { id: 29, text: '¿Qué riesgos técnicos o de privacidad de datos ves al usar herramientas de IA en este piloto dentro de la universidad?', type: 'text' },
        ]
      },
      {
        id: 'C4',
        title: 'C4. Capacidad de monitoreo y aprendizaje',
        questions: [
          { id: 30, text: '¿Se cuenta con mecanismos (encuestas, formularios, grupos focales) para recoger la retroalimentación de los profesores sobre el acompañamiento recibido?', type: 'scale', scaleType: 'A' },
          { id: 31, text: '¿Sería posible registrar de forma sencilla quién usa la herramienta de IA, para qué y con qué frecuencia durante el piloto?', type: 'scale', scaleType: 'A' },
          { id: 32, text: '¿La dependencia tiene la capacidad de sistematizar los aprendizajes del piloto (qué funcionó, qué no y qué ajustes se requieren)?', type: 'scale', scaleType: 'A' },
          { id: 33, text: '¿Qué tipo de evidencia o indicadores te gustaría recoger para saber si el piloto de IA realmente valió la pena?', type: 'text' },
        ]
      }
    ]
  },
  {
    id: 'BARRERAS',
    title: 'BLOQUE D: Barreras y Facilitadores del Piloto',
    subsections: [
      {
        id: 'BARRERAS_S1',
        title: 'Barreras y Facilitadores',
        questions: [
          { id: 34, text: 'La falta de tiempo del equipo para participar en el piloto.', type: 'scale', scaleType: 'B', impact: 'barrier' },
          { id: 35, text: 'La falta de claridad sobre las políticas o lineamientos institucionales de la Javeriana respecto a la IA.', type: 'scale', scaleType: 'B', impact: 'barrier' },
          { id: 36, text: 'El interés y la demanda de los profesores por recibir apoyo y formación en IA.', type: 'scale', scaleType: 'B', impact: 'facilitator' },
          { id: 37, text: 'La existencia de plataformas digitales ya consolidadas en la universidad (Brightspace, Microsoft 365).', type: 'scale', scaleType: 'B', impact: 'facilitator' },
          { id: 38, text: 'La posible resistencia, desconfianza o debates éticos en la comunidad académica frente al uso de IA.', type: 'scale', scaleType: 'B', impact: 'barrier' },
          { id: 39, text: 'Desde tu experiencia en la Javeriana, ¿qué condiciones clave deben cumplirse para que este piloto de IA tenga un impacto pedagógico real y no se quede solo en una moda tecnológica?', type: 'text' },
        ]
      }
    ]
  }
];

export const SCALES = {
  A: [
    { value: 1, label: 'No / Muy bajo' },
    { value: 2, label: 'Inicial' },
    { value: 3, label: 'En desarrollo' },
    { value: 4, label: 'Suficiente' },
    { value: 5, label: 'Consolidado' }
  ],
  B: [
    { value: 1, label: 'Sin impacto' },
    { value: 2, label: 'Bajo impacto' },
    { value: 3, label: 'Impacto moderado' },
    { value: 4, label: 'Alto impacto' },
    { value: 5, label: 'Determinante' }
  ]
};
