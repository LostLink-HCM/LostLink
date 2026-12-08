import { createContext, useContext } from 'react'

// Chỗ trống trên thanh tiêu đề trang (từ sau tên trang tới trước ngày)
export const HeaderSlotContext = createContext(null)

export const useHeaderSlot = () => useContext(HeaderSlotContext)
