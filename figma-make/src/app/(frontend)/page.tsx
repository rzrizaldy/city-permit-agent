import type { Metadata } from 'next'
import PermitWorkspace from '@/components/PermitWorkspace'

export const metadata: Metadata = {
  title: 'Pittsburgh Permit Intake | Demo workspace',
  description:
    'An illustrative five-stage residential deck permit intake workspace for Pittsburgh.',
}

export default function HomePage() {
  return <PermitWorkspace />
}
