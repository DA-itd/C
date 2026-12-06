export interface ServiceLink { label: string; code?: string; url: string }

export interface Service {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  color: number; // 0xRRGGBB
  height: number; // altura de la torre en la escena
  x: number; // posición horizontal en la escena
  z?: number; // profundidad en la escena (más negativo = más al fondo)
  links: ServiceLink[];
}

export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export const SERVICES: Service[] = [
  {
    id: 'tutorias',
    title: 'Programa de Tutorías',
    subtitle: 'Seguimiento académico',
    description: 'Registro y seguimiento del programa institucional de tutoría para coordinadores y tutores.',
    color: 0x1f4e9c, height: 2.6, x: -4.3,
    links: [
      { label: 'Coordinador de Tutoría', code: 'ITD-AC-PO-04-03', url: '/ITD-AC-PO-04-03-app.html' },
      { label: 'Tutor Académico', code: 'ITD-AC-PO-04-02', url: '/tutor.html' },
      { label: 'Reportes y estadísticas', url: '/reportes.html' }
    ]
  },
  {
    id: 'actualizacion',
    title: 'Actualización Docente',
    subtitle: 'Formación continua',
    description: 'Registro a cursos, constancias y consulta de actividades de formación del personal académico.',
    color: 0x7b1034, height: 3.2, x: 0, z: -4.0,
    links: [{ label: 'Acceder al sistema', url: 'https://act-doc-itd.vercel.app' }]
  },
  {
    id: 'siape',
    title: 'SIAPE-ITD',
    subtitle: 'Atención psicológica estudiantil',
    description: 'Sistema Integral de Atención Psicológica Estudiantil de la Oficina de Psicología.',
    color: 0x2f7d6d, height: 2.2, x: 4.3,
    links: [{ label: 'Ingresar a SIAPE-ITD', url: 'https://siape-itd.vercel.app' }]
  }
];
