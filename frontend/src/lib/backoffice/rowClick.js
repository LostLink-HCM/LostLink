// Bấm chỗ trống trên hàng bảng thì làm như bấm tiêu đề. Bỏ qua nút, link, ô nhập, cột thao tác
// (nút bị khóa không nhận click nên sự kiện rơi xuống hàng) và lúc đang bôi đen chữ để sao chép
export const isRowBackgroundClick = (event) =>
  !event.target.closest('a, button, input, select, [data-row-actions]') &&
  !window.getSelection()?.toString()
