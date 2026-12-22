import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'
import { sync3dLibraryOnBoot } from './utils/sync3dLibraryOnBoot.js'

const port = process.env.PORT || 5000
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/amazon_clone'

mongoose
  .connect(mongoUri)
  .then(async () => {
    console.log('MongoDB Connected')
    try {
      await sync3dLibraryOnBoot()
    } catch (syncErr) {
      console.warn('[3D Library] Startup sync warning:', syncErr.message)
    }
    app.listen(port, () => {
      console.log(`Server listening on port ${port}`)
    })
  })
  .catch((err) => {
    console.error('MongoDB connect error', err)
    process.exit(1)
  })
