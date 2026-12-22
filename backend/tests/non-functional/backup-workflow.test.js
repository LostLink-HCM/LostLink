const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const { describe, test } = require('node:test')

const workflowPath = path.resolve(__dirname, '../../../.github/workflows/mongodb-backup.yml')
const workflow = readFileSync(workflowPath, 'utf8').replace(/\r\n/g, '\n')

describe('NFR-06 - sao lưu MongoDB tự động', () => {
  test('lập lịch chạy hằng ngày lúc 04:00 theo giờ Việt Nam', () => {
    assert.ok(
      workflow.includes("    - cron: '0 4 * * *'\n      timezone: Asia/Ho_Chi_Minh"),
      'workflow phải chạy lúc 04:00 mỗi ngày theo GMT+7'
    )
  })

  test('dùng mongodump sao lưu cơ sở dữ liệu LostLink và mã hóa file', () => {
    assert.match(
      workflow,
      /mongodump --uri=\"\$MONGODB_BACKUP_URI\" --db=LostLink --archive --gzip --quiet/
    )
    assert.match(workflow, /gpg --batch[\s\S]*--symmetric --cipher-algo AES256/)
    assert.match(workflow, /test -s \"\$RUNNER_TEMP\/LostLink\.archive\.gz\.gpg\"/)
  })

  test('lưu artifact backup 90 ngày và báo lỗi nếu không có file', () => {
    assert.match(workflow, /uses: actions\/upload-artifact@v\d+/)
    assert.match(workflow, /if-no-files-found: error/)
    assert.match(workflow, /retention-days: 90/)
  })
})
