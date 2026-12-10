// Bộ lọc của các trang quản trị lưu trong sessionStorage theo đường dẫn trang: chuyển sang trang
// khác rồi quay lại vẫn còn, đóng tab hoặc đăng xuất/đăng nhập thì mất.
// Chỉ giữ các khóa có trong bộ lọc mặc định và cùng kiểu, dữ liệu cũ hay hỏng thì bỏ qua
const PREFIX = 'll.filters:'

const storage = () => {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function readStoredFilters(key, defaults) {
  try {
    const saved = JSON.parse(storage()?.getItem(PREFIX + key) || 'null')
    if (!saved || typeof saved !== 'object') return { ...defaults }
    const restored = { ...defaults }
    for (const name of Object.keys(defaults)) {
      if (typeof saved[name] === typeof defaults[name]) restored[name] = saved[name]
    }
    return restored
  } catch {
    return { ...defaults }
  }
}

// Bộ lọc trùng mặc định thì xóa luôn khỏi bộ nhớ
export function writeStoredFilters(key, filters, defaults) {
  try {
    const changed = Object.keys(defaults).some((name) => filters[name] !== defaults[name])
    if (changed) storage()?.setItem(PREFIX + key, JSON.stringify(filters))
    else storage()?.removeItem(PREFIX + key)
  } catch {
    // Trình duyệt chặn bộ nhớ thì thôi không nhớ bộ lọc
  }
}

export function clearStoredFilters() {
  const store = storage()
  if (!store) return
  try {
    for (let index = store.length - 1; index >= 0; index -= 1) {
      const name = store.key(index)
      if (name?.startsWith(PREFIX)) store.removeItem(name)
    }
  } catch {
    // Như trên
  }
}
