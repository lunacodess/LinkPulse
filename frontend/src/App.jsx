import { useEffect, useState } from 'react'
import {
  INITIAL_CAMPAIGNS,
  INITIAL_LINKS,
} from './data/workspaceData'
import { AdminPage } from './pages/AdminPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { BulkImportPage } from './pages/BulkImportPage'
import { CampaignsPage } from './pages/CampaignsPage'
import { CreateLinkPage } from './pages/CreateLinkPage'
import { Dashboard } from './pages/Dashboard'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { LandingPage } from './pages/LandingPage'
import { LinkDetailsPage } from './pages/LinkDetailsPage'
import { LinkGatePage } from './pages/LinkGatePage'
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
  '/gate',
]

function readRoute() {
  const clean = window.location.hash.replace(/^#/, '')
  return ROUTES.includes(clean) ? clean : '/'
}

function App() {
  const [route, setRoute] = useState(readRoute)
  const [currentUser, setCurrentUser] = useState(null)
  const [links, setLinks] = useState(INITIAL_LINKS)
  const [campaigns, setCampaigns] = useState(INITIAL_CAMPAIGNS)
  const [selectedLinkId, setSelectedLinkId] = useState(INITIAL_LINKS[0].id)
  const [campaignFilter, setCampaignFilter] = useState('all')

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(readRoute())
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const navigate = (nextRoute) => {
    if (!ROUTES.includes(nextRoute)) return
    if (nextRoute === '/links' && route !== '/campaigns') {
      setCampaignFilter('all')
    }
    window.location.hash = `#${nextRoute}`
    setRoute(nextRoute)
    window.scrollTo({ top: 0 })
  }

  const handleAuthSuccess = (user) => {
    setCurrentUser(user)
    navigate('/dashboard')
  }

  const handleSignOut = () => {
    setCurrentUser(null)
    navigate('/signin')
  }

  const handleCreateLink = ({ alias, destinationUrl }) => {
    const newLink = {
      id: `lnk-${Date.now()}`,
      alias,
      destinationUrl,
      campaign: campaigns[0]?.name || 'Spring launch',
      tags: ['new'],
      status: 'active',
      clicks: 0,
      clickLimit: null,
      expiryDate: '',
      passwordProtected: false,
      password: '',
      createdAt: new Date().toISOString().slice(0, 10),
      flagged: false,
      flagReason: '',
    }
    setLinks((prev) => [newLink, ...prev])
    setSelectedLinkId(newLink.id)
    return newLink
  }

  const handleImportLinks = (validRows) => {
    const today = new Date().toISOString().slice(0, 10)
    const created = validRows.map((row, idx) => ({
      id: `lnk-imp-${Date.now()}-${idx}`,
      alias: row.alias,
      destinationUrl: row.destinationUrl,
      campaign: row.campaign,
      tags: ['csv-import'],
      status: 'active',
      clicks: 0,
      clickLimit: null,
      expiryDate: '',
      passwordProtected: false,
      password: '',
      createdAt: today,
      flagged: false,
      flagReason: '',
    }))
    setLinks((prev) => [...created, ...prev])
  }

  const handleUpdateLink = (id, patch) => {
    setLinks((prev) =>
      prev.map((link) => (link.id === id ? { ...link, ...patch } : link))
    )
  }

  const handleToggleStatus = (id) => {
    setLinks((prev) =>
      prev.map((link) => {
        if (link.id !== id) return link
        return {
          ...link,
          status: link.status === 'active' ? 'disabled' : 'active',
        }
      })
    )
  }

  const handleDeleteLink = (id) => {
    setLinks((prev) => prev.filter((link) => link.id !== id))
    if (selectedLinkId === id) {
      setSelectedLinkId(null)
    }
  }

  const handleAddCampaign = (campaign) => {
    setCampaigns((prev) => [...prev, campaign])
  }

  const handleDeleteCampaign = (id) => {
    setCampaigns((prev) => prev.filter((camp) => camp.id !== id))
  }

  const openLinkDetails = (id) => {
    setSelectedLinkId(id)
    navigate('/link-details')
  }

  const openGate = (id) => {
    if (id) setSelectedLinkId(id)
    navigate('/gate')
  }

  const openCampaignLinks = (campaignName) => {
    setCampaignFilter(campaignName)
    window.location.hash = '#/links'
    setRoute('/links')
    window.scrollTo({ top: 0 })
  }

  const selectedLink =
    links.find((item) => item.id === selectedLinkId) || links[0] || null
  const accountName = currentUser?.name || 'test'

  switch (route) {
    case '/signin':
      return (
        <SignInPage onNavigate={navigate} onAuthSuccess={handleAuthSuccess} />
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
          onOpenLinkDetails={openLinkDetails}
        />
      )
    case '/create':
      return (
        <CreateLinkPage
          onNavigate={navigate}
          onCreateLink={handleCreateLink}
          onOpenLinkDetails={openLinkDetails}
        />
      )
    case '/links':
      return (
        <MyLinksPage
          key={campaignFilter}
          onNavigate={navigate}
          links={links}
          campaigns={campaigns}
          onSelectLink={setSelectedLinkId}
          onToggleStatus={handleToggleStatus}
          onDeleteLink={handleDeleteLink}
          initialCampaign={campaignFilter}
          accountName={accountName}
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
          onOpenGate={openGate}
          accountName={accountName}
        />
      )
    case '/analytics':
      return (
        <AnalyticsPage
          onNavigate={navigate}
          links={links}
          campaigns={campaigns}
          accountName={accountName}
        />
      )
    case '/campaigns':
      return (
        <CampaignsPage
          onNavigate={navigate}
          links={links}
          campaigns={campaigns}
          onAddCampaign={handleAddCampaign}
          onDeleteCampaign={handleDeleteCampaign}
          onOpenCampaignLinks={openCampaignLinks}
          accountName={accountName}
        />
      )
    case '/import':
      return (
        <BulkImportPage
          onNavigate={navigate}
          existingLinks={links}
          onImportLinks={handleImportLinks}
          accountName={accountName}
        />
      )
    case '/profile':
      return (
        <ProfilePage
          onNavigate={navigate}
          user={currentUser}
          links={links}
          onUpdateUser={setCurrentUser}
          onSignOut={handleSignOut}
        />
      )
    case '/admin':
      return (
        <AdminPage
          onNavigate={navigate}
          links={links}
          onToggleStatus={handleToggleStatus}
          onOpenGate={openGate}
          accountName={accountName}
        />
      )
    case '/gate':
      return <LinkGatePage onNavigate={navigate} link={selectedLink} />
    default:
      return <LandingPage onNavigate={navigate} />
  }
}

export default App
