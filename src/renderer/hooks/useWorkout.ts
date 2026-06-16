import { useState, useRef, useCallback, useEffect } from 'react'

type WorkoutStatus = 'idle' | 'running' | 'paused' | 'done'
type Exercise = 'pushups' | 'squats'

interface WorkoutState {
  status: WorkoutStatus
  currentMinute: number
  secondsRemaining: number
  currentExercise: Exercise
  currentReps: number
  totalPushups: number
  totalSquats: number
  totalMinutes: number
}

function getExercise(minute: number): Exercise {
  return minute % 2 === 1 ? 'pushups' : 'squats'
}

function getReps(exercise: Exercise): number {
  return exercise === 'pushups' ? 10 : 20
}

const TOTAL_MINUTES = 20

const initialState: WorkoutState = {
  status: 'idle',
  currentMinute: 0,
  secondsRemaining: 60,
  currentExercise: 'pushups',
  currentReps: 10,
  totalPushups: 0,
  totalSquats: 0,
  totalMinutes: TOTAL_MINUTES,
}

export function useWorkout() {
  const [state, setState] = useState<WorkoutState>(initialState)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const minuteStartTimeRef = useRef<number>(0)
  const pausedSecondsRef = useRef<number>(60)

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const advanceMinute = useCallback((prevState: WorkoutState): WorkoutState => {
    const nextMinute = prevState.currentMinute + 1

    if (nextMinute > TOTAL_MINUTES) {
      return { ...prevState, status: 'done', secondsRemaining: 0 }
    }

    const exercise = getExercise(nextMinute)
    const reps = getReps(exercise)

    return {
      ...prevState,
      currentMinute: nextMinute,
      secondsRemaining: 60,
      currentExercise: exercise,
      currentReps: reps,
      totalPushups: prevState.totalPushups + (exercise === 'pushups' ? reps : 0),
      totalSquats: prevState.totalSquats + (exercise === 'squats' ? reps : 0),
    }
  }, [])

  const startTicking = useCallback(
    (startingSeconds: number) => {
      minuteStartTimeRef.current = Date.now() - (60 - startingSeconds) * 1000

      intervalRef.current = setInterval(() => {
        const elapsed = Date.now() - minuteStartTimeRef.current
        const remaining = Math.max(0, 60 - Math.floor(elapsed / 1000))

        setState((prev) => {
          if (prev.status !== 'running') return prev

          if (remaining > 0) {
            return { ...prev, secondsRemaining: remaining }
          }

          // Minute is over
          if (prev.currentMinute >= TOTAL_MINUTES) {
            clearTimer()
            return { ...prev, status: 'done', secondsRemaining: 0 }
          }

          // Advance to next minute
          minuteStartTimeRef.current = Date.now()
          const next = advanceMinute(prev)

          if (next.status === 'done') {
            clearTimer()
          }

          return next
        })
      }, 200)
    },
    [advanceMinute, clearTimer]
  )

  const start = useCallback(() => {
    const exercise = getExercise(1)
    const reps = getReps(exercise)

    setState({
      status: 'running',
      currentMinute: 1,
      secondsRemaining: 60,
      currentExercise: exercise,
      currentReps: reps,
      totalPushups: reps,
      totalSquats: 0,
      totalMinutes: TOTAL_MINUTES,
    })

    startTicking(60)
  }, [startTicking])

  const pause = useCallback(() => {
    clearTimer()
    setState((prev) => {
      pausedSecondsRef.current = prev.secondsRemaining
      return { ...prev, status: 'paused' }
    })
  }, [clearTimer])

  const resume = useCallback(() => {
    setState((prev) => ({ ...prev, status: 'running' }))
    startTicking(pausedSecondsRef.current)
  }, [startTicking])

  const reset = useCallback(() => {
    clearTimer()
    setState(initialState)
    pausedSecondsRef.current = 60
  }, [clearTimer])

  useEffect(() => {
    return clearTimer
  }, [clearTimer])

  const completedMinutes = state.status === 'done' ? TOTAL_MINUTES : Math.max(0, state.currentMinute - 1)
  const minuteFraction =
    state.currentMinute > 0 && state.status !== 'done'
      ? (60 - state.secondsRemaining) / 60
      : 0
  const progress = (completedMinutes + minuteFraction) / TOTAL_MINUTES

  return {
    ...state,
    start,
    pause,
    resume,
    reset,
    progress,
  }
}
