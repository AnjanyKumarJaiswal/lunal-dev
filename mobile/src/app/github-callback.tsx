import { router } from 'expo-router'
import { useEffect } from 'react'
import Loader from '@/components/Loader'

/**
 * Where GitHub's answer comes back to on Android, as a link. useGithubConnect has
 * it already and finishes from there: this only steps out of the way.
 */
export default function GithubCallback() {
  useEffect(() => {
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }, [])
  return <Loader />
}
