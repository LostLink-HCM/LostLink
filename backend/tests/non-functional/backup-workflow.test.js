const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const { describe, test } = require('node:test')

const workflowPath = path.resolve(__dirname, '../../../.github/workflows/mongodb-backup.yml')
const workflow = readFileSync(workflowPath, 'utf8').replace(/\r\n/g, '\n')
const restoreWorkflowPath = path.resolve(
  __dirname,
  '../../../.github/workflows/mongodb-restore.yml'
)
const restoreWorkflow = readFileSync(restoreWorkflowPath, 'utf8').replace(/\r\n/g, '\n')

describe('NFR-06 - sao lưu và phục hồi MongoDB', () => {
  test('lập lịch chạy hằng ngày lúc 04:00 theo giờ Việt Nam', () => {
    assert.ok(
      workflow.includes("    - cron: '0 4 * * *'\n      timezone: Asia/Ho_Chi_Minh"),
      'workflow phải chạy lúc 04:00 mỗi ngày theo GMT+7'
    )
  })

  test('dùng mongodump sao lưu cơ sở dữ liệu LostLink và mã hóa file', () => {
    assert.match(
      workflow,
      /mongodump --uri="\$MONGODB_BACKUP_URI" --db=LostLink --archive --gzip --quiet/
    )
    assert.match(workflow, /gpg --batch[\s\S]*--symmetric --cipher-algo AES256/)
    assert.match(workflow, /test -s "\$RUNNER_TEMP\/LostLink\.archive\.gz\.gpg"/)
  })

  test('lưu artifact backup 90 ngày và báo lỗi nếu không có file', () => {
    assert.match(workflow, /uses: actions\/upload-artifact@v\d+/)
    assert.match(workflow, /if-no-files-found: error/)
    assert.match(workflow, /retention-days: 90/)
  })

  test('chỉ cho phép khôi phục thủ công từ nhánh main sau khi xác nhận', () => {
    assert.match(restoreWorkflow, /workflow_dispatch:/)
    assert.match(restoreWorkflow, /if: github\.ref == 'refs\/heads\/main'/)
    assert.match(restoreWorkflow, /RESTORE_LOSTLINK/)
    assert.match(restoreWorkflow, /MONGODB_RESTORE_URI: \$\{\{ secrets\.MONGODB_RESTORE_URI \}\}/)
    assert.match(restoreWorkflow, /\.conclusion == "success"/)
    assert.match(restoreWorkflow, /\.workflow_id == \$workflow_id/)
  })

  test('tải artifact theo run được chọn, giải mã rồi khôi phục LostLink bằng mongorestore', () => {
    assert.match(restoreWorkflow, /uses: actions\/download-artifact@v8/)
    assert.match(restoreWorkflow, /run-id: \$\{\{ inputs\.backup_run_id \}\}/)
    assert.match(
      restoreWorkflow,
      /LostLink-backup-\$\{\{ inputs\.backup_run_id \}\}-\$\{\{ inputs\.backup_run_attempt \}\}/
    )
    assert.match(restoreWorkflow, /--decrypt "\$encrypted_archive"/)
    assert.match(
      restoreWorkflow,
      /mongorestore --uri="\$MONGODB_RESTORE_URI" --archive=\/restore\/LostLink\.archive\.gz --gzip --drop/
    )
  })
})
