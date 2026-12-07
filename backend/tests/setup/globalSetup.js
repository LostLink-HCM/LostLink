const { mkdirSync } = require('node:fs')
const path = require('node:path')
const { MongoMemoryServer } = require('mongodb-memory-server')

let mongod

exports.globalSetup = async () => {
  if (process.platform === 'win32') {
    const directory = path.resolve(__dirname, '../../node_modules/.cache/mongo-temp')
    mkdirSync(directory, { recursive: true })
    process.env.TEMP = directory
    process.env.TMP = directory
  }
  mongod = await MongoMemoryServer.create()
  // Mỗi file test chạy trong một tiến trình con, được tạo sau bước này nên kế thừa biến môi trường
  process.env.MONGO_TEST_URI = mongod.getUri()
}

exports.globalTeardown = async () => {
  await mongod?.stop()
}
