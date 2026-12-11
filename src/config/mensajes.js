// Catálogo único de los mensajes de error: los usan la API simulada (en sus respuestas) y la
// interfaz (al normalizar los errores). Un mensaje se cambia solo aquí

export const MENSAJES = {
  // Errores de la consulta, tal como los ve el usuario
  red: 'No pudimos conectarnos con la biblioteca. Revisa tu conexión a internet e intenta nuevamente.',
  noEncontrado: 'No encontramos lo que buscas.',
  servidor: 'El servidor tuvo un problema. Intenta nuevamente en unos momentos.',
  tiempoAgotado: 'El servidor tardó demasiado en responder. Intenta nuevamente.',
  datosIncompletos: 'La respuesta del servidor llegó incompleta o con un formato inválido. Intenta nuevamente.',
  cancelado: 'La consulta se canceló.',
  desconocido: 'Ocurrió un error inesperado. Intenta nuevamente.',

  // Respuestas de la API a una petición inválida o a un recurso inexistente
  generoRequerido: 'Indica un género para filtrar los libros.',
  limiteInvalido: (maximo) => `El límite debe ser un número entero entre 1 y ${maximo}.`,
  generoInexistente: (id) => `No existe el género «${id}».`,
  libroIdInvalido: (id) => `El id de libro «${id}» no es válido.`,
  libroInexistente: (id) => `No existe un libro con el id «${id}».`,
}
