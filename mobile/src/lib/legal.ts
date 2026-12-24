import * as WebBrowser from 'expo-web-browser'

export const PRIVACY_URL = 'https://lunal.cloud/privacy/'
export const TERMS_URL = 'https://lunal.cloud/terms/'

/** One of Lunal's own pages, over the app. */
export const openPage = (url: string) => void WebBrowser.openBrowserAsync(url)
