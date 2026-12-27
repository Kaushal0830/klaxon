'use client'

import { Suspense } from 'react'
import { ArchitectInterface } from '@/components/features/architect-interface'
import { Loader2 } from 'lucide-react'

export default function ArchitectureAgentPage() {
    return (
        <div className="w-full h-full">
            <Suspense fallback={<div className="w-full h-full flex items-center justify-center"><Loader2 className="w-6 h-6 text-accent animate-spin" /></div>}>
                <ArchitectInterface />
            </Suspense>
        </div>
    )
}
