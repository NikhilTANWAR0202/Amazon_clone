export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Not Found - ${req.originalUrl}` })
}

export const errorHandler = (err, req, res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    console.error(err.message || err)
  }

  let status = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500)
  let message = err.message || 'Server Error'

  if (err.name === 'MulterError') {
    status = 400
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image exceeds 5 MB limit' : err.message
  } else if (err.name === 'CastError') {
    status = 400
    message = 'Invalid resource identifier'
  } else if (err.name === 'ValidationError') {
    status = 400
    message = Object.values(err.errors || {})[0]?.message || 'Validation failed'
  } else if (message === 'Not allowed by CORS') {
    status = 403
  }

  res.status(status).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  })
}
