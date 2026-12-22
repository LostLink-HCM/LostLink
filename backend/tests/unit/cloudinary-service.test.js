const assert = require('node:assert/strict')
const { mock, test } = require('node:test')

const cloudinary = require('../../src/config/cloudinary')
const imageService = require('../../src/services/imageService')

test('đăng ảnh bài lên Cloudinary bằng cấu hình ảnh và giữ URL/public ID trả về', async (t) => {
  const file = { buffer: Buffer.from('fake-image-bytes'), originalname: 'anh.jpg' }
  const uploadStream = mock.method(cloudinary.uploader, 'upload_stream', (options, callback) => ({
    end(buffer) {
      assert.equal(buffer, file.buffer)
      callback(null, {
        secure_url: 'https://res.cloudinary.com/lostlink/image/upload/lostlink/posts/anh.jpg',
        public_id: 'lostlink/posts/anh',
      })
    },
  }))
  t.after(() => uploadStream.mock.restore())

  const [uploaded] = await imageService.uploadPostImages([file])

  assert.deepEqual(uploaded, {
    url: 'https://res.cloudinary.com/lostlink/image/upload/lostlink/posts/anh.jpg',
    publicId: 'lostlink/posts/anh',
  })
  assert.deepEqual(uploadStream.mock.calls[0].arguments[0], {
    folder: 'lostlink/posts',
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  })
})

test('dọn ảnh tải thành công nếu một ảnh khác bị Cloudinary từ chối', async (t) => {
  const successfulFile = { buffer: Buffer.from('good-image'), originalname: 'tot.jpg' }
  const rejectedFile = { buffer: Buffer.from('bad-image'), originalname: 'loi.jpg' }
  const uploadStream = mock.method(cloudinary.uploader, 'upload_stream', (_options, callback) => ({
    end(buffer) {
      if (buffer === rejectedFile.buffer) return callback(new Error('Cloudinary upload failed'))
      callback(null, {
        secure_url: 'https://res.cloudinary.com/lostlink/image/upload/lostlink/posts/tot.jpg',
        public_id: 'lostlink/posts/tot',
      })
    },
  }))
  const deletedIds = []
  const destroy = mock.method(cloudinary.uploader, 'destroy', async (publicId) => {
    deletedIds.push(publicId)
    return { result: 'ok' }
  })
  t.after(() => {
    uploadStream.mock.restore()
    destroy.mock.restore()
  })

  await assert.rejects(imageService.uploadPostImages([successfulFile, rejectedFile]), {
    statusCode: 503,
    errorCode: 'IMAGE_UPLOAD_FAILED',
  })
  assert.deepEqual(deletedIds, ['lostlink/posts/tot'])
})
