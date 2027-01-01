import { useCallback, useEffect, useState } from 'react'
import {
  authApi,
  campaignsApi,
  clearStoredToken,
  deriveDisplayName,
  getStoredToken,
  mapBackendCampaign,
  mapBackendUrl,
  setOnUnauthorized,
  setStoredToken,
  urlsApi,
} from './lib/api'
import { AdminPage } from './pages/AdminPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { BulkImportPage } from './pages/BulkImportPage'
import { CampaignsPage } from './pages/CampaignsPage'
import { CreateLinkPage } from './pages/CreateLinkPage'
import { Dashboard } from './pages/Dashboard'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { LandingPage } from './pages/LandingPage'
import { LinkDetailsPage } from './pages/LinkDetailsPage'
import { MyLinksPage } from './pages/MyLinksPage'
import { ProfilePage } from './pages/ProfilePage'
import { SignInPage } from './pages/SignInPage'
import { SignUpPage } from './pages/SignUpPage'

const ROUTES = [
  '/',
  '/signin',
  '/signup',
  '/forgot-password',
  '/dashboard',
  '/create',
  '/links',
  '/link-details',
  '/analytics',
  '/campaigns',
  '/import',
  '/profile',
  '/admin',
]

const PUBLIC_ROUTES = new Set(['/', '/signin', '/signup', '/forgot-password'])

function readRoute() {
  const clean = window.location.hash.replace(/^#/, '')
  return ROUTES.includes(clean) ? clean : '/'
}

function normalizeUser(profile) {
  return {
    id: profile.id,
    email: profile.email,
    name: deriveDisplayName(profile.email),
    createdAt: profile.created_at ? String(profile.created_at).slice(0, 10) : '',
  }
}

function App() {
  const [route, setRoute] = useState(readRoute)
  const [currentUser, setCurrentUser] = useState(null)
  const [authReady, setAuthReady] = useState(() => !getStoredToken())
  const [sessionNotice, setSessionNotice] = useState(null)
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState(null)
  const [links, setLinks] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [analyticsSummary, setAnalyticsSummary] = useState(null)
  const [selectedLinkId, setSelectedLinkId] = useState(null)
  const [campaignFilter, setCampaignFilter] = useState('all')

  const navigate = useCallback((nextRoute) => {
    if (!ROUTES.includes(nextRoute)) return
    setRoute((prevRoute) => {
      if (nextRoute === '/links' && prevRoute !== '/campaigns') {
        setCampaignFilter('all')
      }
      return nextRoute
    })
    window.location.hash = `#${nextRoute}`
    window.scrollTo({ top: 0 })
  }, [])

  const resetSessionState = useCallback(() => {
    clearStoredToken()
    setCurrentUser(null)
    setLinks([])
    setCampaigns([])
    setAnalyticsSummary(null)
    setSelectedLinkId(null)
    setCampaignFilter('all')
    setDataError(null)
  }, [])

  const loadWorkspaceData = useCallback(async () => {
    setDataLoading(true)
    setDataError(null)
    try {
      const [rawLinks, rawCampaigns, summary] = await Promise.all([
        urlsApi.list(),
        campaignsApi.list(),
        urlsApi.analyticsSummary(7),
      ])
      const mappedLinks = rawLinks.map(mapBackendUrl)
      const mappedCampaigns = rawCampaigns.map(mapBackendCampaign)
      setLinks(mappedLinks)
      setCampaigns(mappedCampaigns)
      setAnalyticsSummary(summary)
      setSelectedLinkId((prev) =>
        prev && mappedLinks.some((item) => item.id === prev)
          ? prev
          : mappedLinks[0]?.id ?? null
      )
    } catch (err) {
      setDataError(err?.message || 'Unable to load workspace data.')
    } finally {
      setDataLoading(false)
    }
  }, [])

  const refreshCampaigns = useCallback(async () => {
    try {
      const rawCampaigns = await campaignsApi.list()
      setCampaigns(rawCampaigns.map(mapBackendCampaign))
    } catch {
      // Keep existing list on silent background stat refresh failure
    }
  }, [])

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(readRoute())
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    setOnUnauthorized(() => {
      resetSessionState()
      setSessionNotice({
        tone: 'error',
        message: 'Your session has expired or is invalid. Please sign in again.',
      })
      navigate('/signin')
    })
    return () => setOnUnauthorized(null)
  }, [navigate, resetSessionState])

  useEffect(() => {
    let active = true
    const token = getStoredToken()
    if (!token) {
      return undefined
    }

    authApi
      .me()
      .then(async (profile) => {
        if (!active) return
        setCurrentUser(normalizeUser(profile))
        await loadWorkspaceData()
      })
      .catch((err) => {
        if (!active) return
        resetSessionState()
        if (err?.status !== 401) {
          setSessionNotice({
            tone: 'error',
            message: err?.message || 'Unable to restore your session.',
          })
        }
      })
      .finally(() => {
        if (active) setAuthReady(true)
      })

    return () => {
      active = false
    }
  }, [loadWorkspaceData, resetSessionState])

  useEffect(() => {
    if (!authReady || currentUser || PUBLIC_ROUTES.has(route)) return
    if (window.location.hash !== '#/signin') {
      window.location.hash = '#/signin'
    }
  }, [authReady, currentUser, route])

  const handleAuthSuccess = async ({ token, rememberMe = true }) => {
    setStoredToken(token, rememberMe)
    setSessionNotice(null)
    try {
      const profile = await authApi.me()
      setCurrentUser(normalizeUser(profile))
      await loadWorkspaceData()
      navigate('/dashboard')
    } catch (err) {
      resetSessionState()
      setSessionNotice({
        tone: 'error',
        message: err?.message || 'Unable to load your workspace after sign in.',
      })
      navigate('/signin')
    }
  }

  const handleSignOut = () => {
    resetSessionState()
    setSessionNotice(null)
    navigate('/signin')
  }

  const handleCreateLink = async (payload) => {
    const raw = await urlsApi.create(payload)
    const created = mapBackendUrl(raw)
    setLinks((prev) => [created, ...prev])
    setSelectedLinkId(created.id)
    refreshCampaigns()
    return created
  }

  const handleImportLinks = async (items) => {
    const response = await urlsApi.bulkImport(items)
    const created = response.results
      .filter((row) => row.status === 'created' && row.url)
      .map((row) => mapBackendUrl(row.url))
    if (created.length > 0) {
      setLinks((prev) => [...created, ...prev])
      setSelectedLinkId(created[0].id)
      refreshCampaigns()
    }
    return response
  }

  const handleUpdateLink = async (shortCode, patch) => {
    const raw = await urlsApi.update(shortCode, patch)
    const updated = mapBackendUrl(raw)
    setLinks((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    )
    refreshCampaigns()
    return updated
  }

  const handleToggleStatus = async (link) => {
    const raw = await urlsApi.update(link.shortCode, {
      is_active: !link.isActive,
    })
    const updated = mapBackendUrl(raw)
    setLinks((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    )
    refreshCampaigns()
    return updated
  }

  const handleDeleteLink = async (link) => {
    await urlsApi.remove(link.shortCode)
    setLinks((prev) =>
      prev.map((item) =>
        item.id === link.id
          ? {
              ...item,
              isActive: false,
              status: item.isExpired ? 'expired' : 'disabled',
            }
          : item
      )
    )
    refreshCampaigns()
  }

  const handleAddCampaign = async (payload) => {
    const raw = await campaignsApi.create(payload)
    const created = mapBackendCampaign(raw)
    setCampaigns((prev) => [created, ...prev])
    return created
  }

  const handleUpdateCampaign = async (id, payload) => {
    const raw = await campaignsApi.update(id, payload)
    const updated = mapBackendCampaign(raw)
    setCampaigns((prev) =>
      prev.map((camp) => (camp.id === updated.id ? updated : camp))
    )
    setLinks((prev) =>
      prev.map((link) =>
        link.campaignId === updated.id
          ? { ...link, campaign: updated.name }
          : link
      )
    )
    return updated
  }

  const handleDeleteCampaign = async (id) => {
    await campaignsApi.remove(id)
    setCampaigns((prev) => prev.filter((camp) => camp.id !== id))
    setLinks((prev) =>
      prev.map((link) =>
        link.campaignId === id
          ? { ...link, campaignId: null, campaign: 'Unassigned' }
          : link
      )
    )
  }

  const openLinkDetails = (id) => {
    setSelectedLinkId(id)
    navigate('/link-details')
  }

  const openCampaignLinks = (campaignId) => {
    setCampaignFilter(String(campaignId))
    window.location.hash = '#/links'
    setRoute('/links')
    window.scrollTo({ top: 0 })
  }

  if (!authReady && !PUBLIC_ROUTES.has(route)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-forest-journey text-mist">
        <p className="font-mono text-[12.5px] text-mist-muted">
          Restoring LinkPulse session...
        </p>
      </div>
    )
  }

  const selectedLink =
    links.find((item) => item.id === selectedLinkId) || links[0] || null
  const accountName = currentUser?.name || currentUser?.email || ''

  switch (route) {
    case '/signin':
      return (
        <SignInPage
          onNavigate={navigate}
          onAuthSuccess={handleAuthSuccess}
          initialStatus={sessionNotice}
        />
      )
    case '/signup':
      return (
        <SignUpPage onNavigate={navigate} onAuthSuccess={handleAuthSuccess} />
      )
    case '/forgot-password':
      return <ForgotPasswordPage onNavigate={navigate} />
    case '/dashboard':
      return (
        <Dashboard
          onNavigate={navigate}
          user={currentUser}
          links={links}
          campaigns={campaigns}
          summary={analyticsSummary}
          loading={dataLoading}
          error={dataError}
          onRetry={loadWorkspaceData}
          onOpenLinkDetails={openLinkDetails}
          onSignOut={handleSignOut}
        />
      )
    case '/create':
      return (
        <CreateLinkPage
          onNavigate={navigate}
          campaigns={campaigns}
          accountName={accountName}
          onCreateLink={handleCreateLink}
          onOpenLinkDetails={openLinkDetails}
          onSignOut={handleSignOut}
        />
      )
    case '/links':
      return (
        <MyLinksPage
          key={campaignFilter}
          onNavigate={navigate}
          links={links}
          campaigns={campaigns}
          loading={dataLoading}
          error={dataError}
          onSelectLink={setSelectedLinkId}
          onToggleStatus={handleToggleStatus}
          onDeleteLink={handleDeleteLink}
          initialCampaign={campaignFilter}
          accountName={accountName}
          onSignOut={handleSignOut}
        />
      )
    case '/link-details':
      return (
        <LinkDetailsPage
          key={selectedLink?.id || 'none'}
          onNavigate={navigate}
          link={selectedLink}
          campaigns={campaigns}
          onUpdateLink={handleUpdateLink}
          accountName={accountName}
          onSignOut={handleSignOut}
        />
      )
    case '/analytics':
      return (
        <AnalyticsPage
          onNavigate={navigate}
          accountName={accountName}
          onSignOut={handleSignOut}
        />
      )
    case '/campaigns':
      return (
        <CampaignsPage
          onNavigate={navigate}
          campaigns={campaigns}
          loading={dataLoading}
          error={dataError}
          onAddCampaign={handleAddCampaign}
          onUpdateCampaign={handleUpdateCampaign}
          onDeleteCampaign={handleDeleteCampaign}
          onOpenCampaignLinks={openCampaignLinks}
          accountName={accountName}
          onSignOut={handleSignOut}
        />
      )
    case '/import':
      return (
        <BulkImportPage
          onNavigate={navigate}
          existingLinks={links}
          campaigns={campaigns}
          onImportLinks={handleImportLinks}
          accountName={accountName}
          onSignOut={handleSignOut}
        />
      )
    case '/profile':
      return (
        <ProfilePage
          onNavigate={navigate}
          user={currentUser}
          links={links}
          onSignOut={handleSignOut}
        />
      )
    case '/admin':
      return (
        <AdminPage
          onNavigate={navigate}
          links={links}
          loading={dataLoading}
          error={dataError}
          onToggleStatus={handleToggleStatus}
          onOpenLinkDetails={openLinkDetails}
          accountName={accountName}
          onSignOut={handleSignOut}
        />
      )
    default:
      return <LandingPage onNavigate={navigate} />
  }
}

export default App
