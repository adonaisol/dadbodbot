import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'

export async function initNotifications() {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions()
      if (perm.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions()
        if (req.display !== 'granted') {
          console.log('Notification permission denied')
          return
        }
      }

      // Cancel existing first to prevent duplicate scheduling
      try {
        await LocalNotifications.cancel({
          notifications: [{ id: 1 }, { id: 2 }]
        })
      } catch (cancelErr) {
        console.warn('Error canceling existing notifications:', cancelErr)
      }

      // Schedule morning and evening notifications
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 1,
            title: 'DadBodBot',
            body: 'Morning workout? 10 min of push-ups & squats 💪',
            schedule: {
              every: 'day',
              on: {
                hour: 8,
                minute: 0
              }
            }
          },
          {
            id: 2,
            title: 'DadBodBot',
            body: 'Evening session? Crush those reps before dinner 🔥',
            schedule: {
              every: 'day',
              on: {
                hour: 18,
                minute: 0
              }
            }
          }
        ]
      })
      console.log('Daily notifications scheduled successfully')
    } catch (err) {
      console.error('Failed to schedule local notifications:', err)
    }
  } else if ((window as any).electronAPI) {
    console.log('Running in Electron, notifications managed by main process')
  }
}
