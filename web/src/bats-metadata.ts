import type { BatsResult, Course, Replay, CalculationProgress } from './types';

const numeric = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
export function batsNumber(value: number): string { return numeric.format(value); }
export function familyName(course: Course): string {
    return course.family === 'corridors' ? 'Коридоры' : course.family === 'branches' ? 'Развилки' : course.family === 'foraging' ? 'Еда и пути' : 'Лабиринт';
}
export function flightHorizon(replay: Replay, result?: BatsResult): number {
    return Math.max(1, replay.horizon || replay.budgets?.horizon || result?.budgets?.horizon || Math.max(0, ...replay.individuals.map(individual => individual.points.length - 1)));
}
export function teamGenerations(result: BatsResult): number[] {
    if (result.replay_generations?.length) return result.replay_generations;
    const available = [...new Set(result.progress.map(point => point.generation))].sort((a, b) => a - b);
    if (!available.length) return [1];
    return Array.from({ length: Math.min(5, available.length) }, (_, index) => available[Math.round(index * (available.length - 1) / Math.max(1, Math.min(5, available.length) - 1))]);
}
export function teachingGenerations(result: BatsResult): number[] {
    if (result.demo_generations?.length === 5) return result.demo_generations;
    const available = teamGenerations(result);
    const first = available[0], last = available.at(-1)!;
    return [first, first, first, available[Math.floor(available.length / 2)], last];
}

export function calculationCaption(progress: CalculationProgress): string {
    return `Считаем: ${progress.completed} / ${progress.total}${progress.repeat === null ? ' · Ждём очередь' : ` · Повтор ${progress.repeat + 1} · Поколение ${progress.generation}`} · ${batsNumber(progress.elapsed_ms / 1000)} с`;
}
