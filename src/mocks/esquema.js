// Esquema de la API GraphQL simulada. Las consultas se ejecutan de verdad contra él
// (mocks/handlers.js): se responden solo los campos pedidos y los errores llevan path y extensions.
// GraphQL conviene para las relaciones: un usuario trae sus préstamos y cada préstamo su libro en
// una sola consulta. El argumento id es ID (texto) para validarlo con convertirEntero; los ids de
// los tipos son enteros, igual que en la API REST
export const ESQUEMA = `
  type Query {
    "Un libro con sus copias y los préstamos actuales"
    libro(id: ID!): Libro
    "Todos los usuarios, por nombre, con los libros que tienen en préstamo"
    usuarios: [Usuario!]!
  }

  type Genero {
    id: ID!
    nombre: String!
  }

  type Libro {
    id: Int!
    titulo: String!
    autor: String!
    "ISBN-13, solo dígitos"
    isbn: String!
    "Año de la primera edición como libro en su idioma original"
    anioPublicacion: Int!
    "Resumen breve del contenido"
    sinopsis: String!
    genero: Genero!
    copiasTotales: Int!
    copiasPrestadas: Int!
    copiasDisponibles: Int!
    prestamos: [Prestamo!]!
  }

  type Usuario {
    id: Int!
    nombre: String!
    prestamos: [Prestamo!]!
  }

  type Prestamo {
    id: Int!
    "Fecha en formato AAAA-MM-DD"
    fechaPrestamo: String!
    "Fecha comprometida de devolución, en formato AAAA-MM-DD"
    fechaDevolucion: String!
    libro: Libro!
    usuario: Usuario!
  }
`
