// Thứ tự danh sách bài đăng ở khu quản trị: mới nhất trước (mặc định) hoặc cũ nhất trước.
// _id phụ để các bài đăng cùng thời điểm vẫn có thứ tự cố định
const POST_SORTS = ['newest', 'oldest']

const postSortOrder = (sort) =>
  sort === 'oldest' ? { createdAt: 1, _id: 1 } : { createdAt: -1, _id: -1 }

module.exports = { POST_SORTS, postSortOrder }
