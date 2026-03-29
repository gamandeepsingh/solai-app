import { getLocal, setLocal } from './storage'
import type { ScheduledJob } from '../types/agent'

export async function getScheduledJobs(): Promise<ScheduledJob[]> {
  return (await getLocal('scheduledJobs')) ?? []
}

export async function addScheduledJob(job: Omit<ScheduledJob, 'id' | 'createdAt'>): Promise<ScheduledJob> {
  const newJob: ScheduledJob = { ...job, id: crypto.randomUUID(), createdAt: Date.now() }
  const existing = await getScheduledJobs()
  await setLocal('scheduledJobs', [...existing, newJob])
  return newJob
}

export async function removeScheduledJob(id: string): Promise<void> {
  const all = await getScheduledJobs()
  await setLocal('scheduledJobs', all.filter(j => j.id !== id))
}
