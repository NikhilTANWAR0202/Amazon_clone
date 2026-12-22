import 'dotenv/config'
import mongoose from 'mongoose'
import { expireReservations } from './utils/payment.js'
import app from './app.js'
import { sync3dLibraryOnBoot } from './utils/sync3dLibraryOnBoot.js'

const port = process.env.PORT || 5000
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/amazon_clone'

mongoose
  .connect(mongoUri)
  .then(() => {
    console.log('MongoDB Connected')
    app.listen(port, () => {
      console.log(`Server listening on port ${port}`)
      sync3dLibraryOnBoot().catch(err => console.warn('[3D Library] Startup sync warning:', err.message))
      const releaseExpired = () => expireReservations().catch(err => console.error('Reservation cleanup failed', err.message))
      releaseExpired()
      setInterval(releaseExpired, 60000).unref()
    })
  })
  .catch((err) => {
    console.error('MongoDB connect error', err)
    process.exit(1)
  })
