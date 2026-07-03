import { useEffect, useState } from 'react'

export default function Toast({ message, type = 'success', onClose, duration = 3500 }) {
    const [exiting, setExiting] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setExiting(true), duration)
        return () => clearTimeout(timer)
    }, [duration])

    useEffect(() => {
        if (!exiting) return
        const timer = setTimeout(onClose, 200)
        return () => clearTimeout(timer)
    }, [exiting, onClose])

    return (
        <div className={`toast toast-${type} ${exiting ? 'toast-exit' : ''}`}>
            <span className="toast-icon">{type === 'success' ? '✓' : '✕'}</span>
            <span>{message}</span>
            <button className="toast-close" onClick={() => setExiting(true)}>✕</button>
        </div>
    )
}