import { useCallback, useEffect, useState } from 'react'
import { BrowserProvider, JsonRpcSigner } from 'ethers'
import logger from '@/logger'

const log = logger.withContext('useWallet')

declare global {
  interface Window {
    ethereum?: any
  }
}

interface WalletState {
  account: string | null
  chainId: number | null
  provider: BrowserProvider | null
  signer: JsonRpcSigner | null
  isConnecting: boolean
  error: string | null
}

const INITIAL: WalletState = {
  account: null,
  chainId: null,
  provider: null,
  signer: null,
  isConnecting: false,
  error: null,
}

function getProvider(): BrowserProvider | null {
  if (typeof window !== 'undefined' && window.ethereum) {
    return new BrowserProvider(window.ethereum)
  }
  return null
}

export function useWallet() {
  const [state, setState] = useState<WalletState>(INITIAL)

  const refreshState = useCallback(async (provider: BrowserProvider) => {
    const [accounts, network] = await Promise.all([
      provider.listAccounts(),
      provider.getNetwork(),
    ])

    if (accounts.length === 0) {
      log.info('No accounts found — clearing wallet state')
      setState(INITIAL)
      return
    }

    const signer = await provider.getSigner()
    const account = accounts[0].address
    const chainId = Number(network.chainId)
    log.success(`Wallet state refreshed`, { account, chainId })
    setState({
      account,
      chainId,
      provider,
      signer,
      isConnecting: false,
      error: null,
    })
  }, [])


  useEffect(() => {
    const provider = getProvider()
    if (!provider) return

    provider.listAccounts().then((accounts) => {
      if (accounts.length > 0) {
        log.info('Existing wallet session detected — restoring state')
        refreshState(provider).catch((err) => log.error('Failed to restore wallet state', err))
      } else {
        log.info('No existing wallet session found')
      }
    })
  }, [refreshState])


  useEffect(() => {
    const eth = window.ethereum
    if (!eth) return

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        log.warn('MetaMask accounts removed — wallet disconnected')
        setState(INITIAL)
      } else {
        log.info('MetaMask accounts changed', { accounts })
        const provider = getProvider()!
        refreshState(provider).catch((err) => log.error('Failed to refresh after account change', err))
      }
    }

    const handleChainChanged = () => {
      log.info('MetaMask chain changed — refreshing state')
      const provider = getProvider()!
      refreshState(provider).catch((err) => log.error('Failed to refresh after chain change', err))
    }

    eth.on('accountsChanged', handleAccountsChanged)
    eth.on('chainChanged', handleChainChanged)

    return () => {
      eth.removeListener('accountsChanged', handleAccountsChanged)
      eth.removeListener('chainChanged', handleChainChanged)
    }
  }, [refreshState])


  const connect = useCallback(async () => {
    const provider = getProvider()
    if (!provider) {
      log.warn('MetaMask not detected — cannot connect')
      setState((s) => ({
        ...s,
        error: 'MetaMask is not installed. Please install it from metamask.io.',
      }))
      return
    }

    log.info('Requesting wallet connection…')
    setState((s) => ({ ...s, isConnecting: true, error: null }))
    try {
      await provider.send('wallet_requestPermissions', [{ eth_accounts: {} }]).catch(() => null)
      await provider.send('eth_requestAccounts', [])
      await refreshState(provider)
      log.success('Wallet connected successfully')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to connect wallet.'
      log.error('Wallet connection failed', { message })
      setState((s) => ({
        ...s,
        isConnecting: false,
        error: message,
      }))
    }
  }, [refreshState])

  const disconnect = useCallback(() => {
    log.info('Wallet disconnected — dApp state cleared')
    setState(INITIAL)
  }, [])

  return { ...state, connect, disconnect }
}
