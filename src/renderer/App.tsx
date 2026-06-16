import { useEffect, useRef } from 'react'
import { useWorkout } from './hooks/useWorkout'
import { initNotifications } from './services/notifications'

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

let audioCtx: AudioContext | null = null

function beep(frequency: number, duration: number): void {
  if (!audioCtx) audioCtx = new AudioContext()
  const osc = audioCtx.createOscillator()
  const gain = audioCtx.createGain()
  osc.connect(gain)
  gain.connect(audioCtx.destination)
  osc.frequency.value = frequency
  osc.type = 'sine'
  gain.gain.value = 0.3
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration)
  osc.start()
  osc.stop(audioCtx.currentTime + duration)
}

export default function App() {
  const workout = useWorkout()
  const prevSecondsRef = useRef(workout.secondsRemaining)

  useEffect(() => {
    initNotifications()
  }, [])

  useEffect(() => {
    const prev = prevSecondsRef.current
    const cur = workout.secondsRemaining
    prevSecondsRef.current = cur

    if (workout.status !== 'running' || cur >= prev) return

    if (cur >= 1 && cur <= 5) {
      // Higher pitch + longer beep at 1 second to signal transition
      const freq = cur === 1 ? 1320 : 880
      const dur = cur === 1 ? 0.25 : 0.1
      beep(freq, dur)
    }
  }, [workout.secondsRemaining, workout.status])

  return (
    <>
      <div className="drag-region" />
      <div className="app">
        {workout.status === 'idle' && (
          <>
            <div className="idle-title">DADBODBOT</div>
            <div className="idle-subtitle">20 min · push-ups & squats</div>
            <div className="controls">
              <button className="btn btn-primary" onClick={workout.start}>START</button>
            </div>
          </>
        )}

        {(workout.status === 'running' || workout.status === 'paused') && (
          <>
            <div className="exercise-card">
              <div className={`exercise-name ${workout.currentExercise === 'pushups' ? 'pushups' : 'squats'}`}>
                {workout.currentExercise === 'pushups' ? 'PUSH-UPS' : 'SQUATS'}
              </div>
              <div className="exercise-reps">
                {workout.currentExercise === 'pushups' ? '10 reps' : '20 reps'}
              </div>
            </div>

            <div className={`timer${workout.status === 'running' && workout.secondsRemaining <= 5 ? ' pulse' : ''}`}>
              {formatTime(workout.secondsRemaining)}
            </div>

            <div className="progress-text">
              MINUTE {workout.currentMinute} OF {workout.totalMinutes}
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${(workout.currentMinute / workout.totalMinutes) * 100}%` }}
              />
            </div>

            <div className="controls">
              <button className="btn btn-primary" onClick={workout.status === 'running' ? workout.pause : workout.resume}>
                {workout.status === 'running' ? 'PAUSE' : 'RESUME'}
              </button>
              <button className="btn" onClick={workout.reset}>RESET</button>
            </div>

            <div className="stats">
              <div>
                <div className="stat-value">{workout.totalPushups}</div>
                <div className="stat-label">Push-ups</div>
              </div>
              <div>
                <div className="stat-value">{workout.totalSquats}</div>
                <div className="stat-label">Squats</div>
              </div>
            </div>
          </>
        )}

        {workout.status === 'done' && (
          <>
            <div className="done-title">DONE</div>
            <div className="done-stats">
              <div>
                <div className="stat-value">{workout.totalPushups}</div>
                <div className="stat-label">Push-ups</div>
              </div>
              <div>
                <div className="stat-value">{workout.totalSquats}</div>
                <div className="stat-label">Squats</div>
              </div>
            </div>
            <div className="controls">
              <button className="btn btn-primary" onClick={workout.reset}>RESET</button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
