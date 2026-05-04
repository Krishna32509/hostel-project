import { createPortal } from 'react-dom'

export default function Modal({ children }) {
  return createPortal(
    <div style={{
      position:'fixed', top:0, left:0, right:0, bottom:0,
      background:'rgba(0,0,0,0.5)', zIndex:9999,
      display:'flex', alignItems:'center', justifyContent:'center', padding:20
    }}>
      {children}
    </div>,
    document.body
  )
}
