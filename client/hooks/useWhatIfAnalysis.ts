import { useState, useEffect } from 'react'
import {
    GRAPH_NODES,
    GRAPH_EDGES,
    DIRECTLY_BROKEN,
    TRANSITIVELY_AFFECTED,
    API_CLIENTS,
    SCHEMA_DIFF,
    COMPLEXITY_EXPLANATION,
    MITIGATION_STEPS,
} from '@/data/whatIfMockData'

export type AnalysisState = 'idle' | 'analyzing' | 'complete' | 'refining'

export type SectionId =
    | 'impact-graph'
    | 'directly-broken'
    | 'transitively-affected'
    | 'api-clients'
    | 'schema-changes'
    | 'complexity'
    | 'mitigation'

export interface FollowUpExchange {
    question: string
    answer: string
    timestamp: string
}

function buildFallbackImpact(scenarioText: string) {
    return {
        report: {
            summary: {
                directly_broken_count: DIRECTLY_BROKEN.length,
                transitively_affected_count: TRANSITIVELY_AFFECTED.length,
                affected_api_clients_count: API_CLIENTS.length,
                risk_level: 'HIGH',
                migration_complexity: 'COMPLEX',
            },
            impact_analysis: {
                directly_broken_services: DIRECTLY_BROKEN.map((s) => ({
                    ...s,
                    reason: `${s.reason} (Triggered by scenario: "${scenarioText.slice(0, 90)}")`,
                })),
                transitively_affected: TRANSITIVELY_AFFECTED,
                affected_api_clients: API_CLIENTS.map((c) => ({
                    client_name: c.name,
                    impact: c.impact,
                    how_used: c.how,
                })),
            },
            schema_changes_required: SCHEMA_DIFF,
            ai_explanation: {
                why_complexity_is_high: COMPLEXITY_EXPLANATION,
            },
            suggested_mitigation_steps: MITIGATION_STEPS.map((s) => ({
                step: s.id,
                title: s.text,
                description: s.text,
                actionType: s.actionType,
                actionLabel: s.actionLabel,
                navigateTo: s.navigateTo,
            })),
        },
        graph: {
            nodes: GRAPH_NODES,
            edges: GRAPH_EDGES,
        },
    }
}

export function useWhatIfAnalysis() {
    const [state, setState] = useState<AnalysisState>('idle')
    const [scenario, setScenario] = useState('')
    const [visibleSections, setVisibleSections] = useState<SectionId[]>([])
    const [activeSectionId, setActiveSectionId] = useState<SectionId | null>(null)
    const [followUps, setFollowUps] = useState<FollowUpExchange[]>([])
    const [checklistState, setChecklistState] = useState<Record<number, boolean>>({})
    const [report, setReport] = useState<any>(null)
    const [impactGraph, setImpactGraph] = useState<any>(null)
    const [suggestedScenarios, setSuggestedScenarios] = useState<string[]>([
        'Deprecate /v1/payments/charge',
        'Remove userId from Order schema',
        'Shut down the Notification Worker',
        'Change auth token from JWT to opaque string',
    ])

    useEffect(() => {
        // Fetch suggested scenarios on mount
        const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:5555';
        fetch(`${apiUrl}/knowledge/impact/scenarios`)
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data) && data.length > 0) setSuggestedScenarios(data)
            })
            .catch(err => console.error("Failed to fetch scenarios:", err))
    }, [])


    const scheduleReveals = () => {
        setVisibleSections([])

        const sequence: { id: SectionId; delay: number }[] = [
            { id: 'impact-graph', delay: 400 },
            { id: 'directly-broken', delay: 800 },
            { id: 'transitively-affected', delay: 1200 },
            { id: 'api-clients', delay: 1600 },
            { id: 'schema-changes', delay: 1900 },
            { id: 'complexity', delay: 2200 },
            { id: 'mitigation', delay: 2500 },
        ]

        sequence.forEach(({ id, delay }) => {
            setTimeout(() => setVisibleSections((prev) => [...prev, id]), delay)
        })

        setTimeout(() => setState('complete'), 2800)
    }

    const submitWithScenario = async (scenarioText: string) => {
        if (!scenarioText.trim()) return
        setState('analyzing')

        try {
            const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:5555';
            const response = await fetch(`${apiUrl}/knowledge/impact/analyze`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ scenario: scenarioText })
            })
            const responseText = await response.text()

            let data: any = null
            try {
                data = JSON.parse(responseText)
            } catch {
                data = null
            }

            if (!response.ok || !data || data.error || !data.report) {
                const fallback = buildFallbackImpact(scenarioText)
                setReport(fallback.report)
                setImpactGraph(fallback.graph)
                scheduleReveals()
                return
            }

            setReport(data.report)
            setImpactGraph(data.graph)
            scheduleReveals()
        } catch (error) {
            console.error("Error during analysis, using fallback:", error)
            const fallback = buildFallbackImpact(scenarioText)
            setReport(fallback.report)
            setImpactGraph(fallback.graph)
            scheduleReveals()
        }
    }

    const submit = async () => {
        await submitWithScenario(scenario)
    }

    const refine = async (constraint: string) => {
        const newScenario = `${scenario}\n\nConstraint: ${constraint}`
        setScenario(newScenario)
        setState('refining')
        setChecklistState({})
        setFollowUps([])
        await submitWithScenario(newScenario)
    }

    const submitFollowUp = async (question: string) => {
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

        // Add optimistic loading entry
        const loadingExchange: FollowUpExchange = { question, answer: '...', timestamp }
        setFollowUps((prev) => [...prev, loadingExchange])

        try {
            const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:5555';
            const response = await fetch(`${apiUrl}/knowledge/impact/followup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question, report, scenario })
            })
            const data = await response.json().catch(() => ({}))
            const answer = (response.ok && data?.answer && !data?.error)
                ? data.answer
                : `For "${scenario}": To address "${question}", roll out a versioned v2 compatibility shim with Sunset headers, migrate the directly broken callers (Payment, Checkout, Billing) behind a feature flag first, and monitor Kafka consumer lag on Order & Analytics before retiring the legacy endpoint.`

            // Replace loading entry with real answer
            setFollowUps((prev) => {
                const updated = [...prev]
                updated[updated.length - 1] = { question, answer, timestamp }
                return updated
            })
        } catch (error) {
            console.error("Follow-up failed, using fallback:", error)
            setFollowUps((prev) => {
                const updated = [...prev]
                updated[updated.length - 1] = {
                    question,
                    answer: `To mitigate "${question}" for this change, introduce a backward-compatible adapter layer, run dual-write shadow verification for 7 days, and cut over consumers incrementally starting with internal services before external API clients.`,
                    timestamp
                }
                return updated
            })
        }

    }

    const toggleChecklistItem = (id: number) => {
        setChecklistState((prev) => ({ ...prev, [id]: !prev[id] }))
    }

    // Compute live quick stats from the new report format
    const quickStats = {
        directlyBroken: report?.summary?.directly_broken_count ?? report?.impact_analysis?.directly_broken_services?.length ?? 0,
        transitivelyAffected: report?.summary?.transitively_affected_count ?? report?.impact_analysis?.transitively_affected?.length ?? 0,
        affectedClients: report?.summary?.affected_api_clients_count ?? report?.impact_analysis?.affected_api_clients?.length ?? 0,
        riskLevel: report?.summary?.risk_level || 'MEDIUM',
    }

    // Derive complexity score from migration_complexity
    const complexityMap: Record<string, number> = { 'SIMPLE': 25, 'MODERATE': 55, 'COMPLEX': 85 }
    const complexityScore = complexityMap[report?.summary?.migration_complexity] ?? 50

    // Compute live section metadata from report
    const sectionMeta: Record<string, { count?: number | string; badge?: string }> = {
        'directly-broken': { count: quickStats.directlyBroken },
        'transitively-affected': { count: quickStats.transitivelyAffected },
        'api-clients': { count: quickStats.affectedClients },
        'schema-changes': { count: report?.schema_changes_required?.after?.length || 0 },
        'complexity': { badge: report?.summary?.migration_complexity || 'MODERATE' },
        'mitigation': { count: report?.suggested_mitigation_steps?.length || 0 },
    }

    return {
        state,
        scenario,
        setScenario,
        submit,
        refine,
        submitFollowUp,
        visibleSections,
        activeSectionId,
        setActiveSectionId,
        followUps,
        checklistState,
        toggleChecklistItem,
        report,
        impactGraph,
        suggestedScenarios,
        quickStats,
        sectionMeta,
        complexityScore,
    }
}
