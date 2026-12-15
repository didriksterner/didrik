import { describe, expect, it } from 'vitest'

import type { Project } from '@/data/projects'
import { projectInput, slugify } from '@/lib/catalog-schema'
import { formatDate, isPartialDate, parseDuration } from '@/lib/format'
import { projectArtists } from '@/data/projects'
import {
  emptyProjectForm,
  formToInput,
  projectFormSchema,
  projectToForm,
} from './project-form-model'

const project: Project = {
  slug: 'salt-year',
  artist: 'Wren Calloway',
  title: 'Salt Year',
  type: 'album',
  status: 'released',
  year: 2025,
  date: '2025-04-18',
  cover: '/img/salt-year.png',
  sleeve: { bg: '#e9e1d8', ink: '#3a3029' },
  tagline: 'Second album.',
  genres: ['Ambient folk', 'Slowcore'],
  notes: ['First paragraph.', 'Second paragraph.'],
  tracks: [
    { title: 'Moddergat, 7:14 AM', duration: 129 },
    { title: 'Salt Year', duration: 292, note: 'Single' },
  ],
  credits: [{ role: 'Mixed', name: 'Femke Dijkstra' }],
  files: [
    {
      kind: 'master',
      label: 'Final masters',
      format: 'WAV',
      size: '2.1 GB',
      added: '2025-03-02',
    },
  ],
  links: [{ label: 'Bandcamp', href: 'https://example.com' }],
}

describe('project editor model', () => {
  it('round-trips a project through the form without losing data', () => {
    const values = projectToForm(project, true)
    expect(projectFormSchema.safeParse(values).success).toBe(true)
    const input = formToInput(values)
    expect(projectInput.safeParse(input).success).toBe(true)
    expect(input).toMatchObject({
      slug: 'salt-year',
      genres: ['Ambient folk', 'Slowcore'],
      notes: ['First paragraph.', 'Second paragraph.'],
      tracks: project.tracks,
      progress: null,
      published: true,
    })
  })

  it('rejects an unreadable track length and an empty title', () => {
    const values = emptyProjectForm('BC-012')
    values.tracks = [
      {
        title: 'Intro',
        duration: 'four minutes',
        note: '',
        audioId: '',
        audioName: '',
      },
    ]
    const result = projectFormSchema.safeParse(values)
    expect(result.success).toBe(false)
    const paths = result.error?.issues.map((i) => i.path.join('.'))
    expect(paths).toContain('title')
    expect(paths).toContain('tracks.0.duration')
  })

  it('only accepts web links for covers and store links', () => {
    const input = formToInput(projectToForm(project, true))
    expect(
      projectInput.safeParse({ ...input, cover: 'javascript:alert(1)' })
        .success,
    ).toBe(false)
    expect(
      projectInput.safeParse({
        ...input,
        links: [{ label: 'x', href: 'javascript:alert(1)' }],
      }).success,
    ).toBe(false)
  })
})

describe('helpers', () => {
  it('parses track lengths', () => {
    expect(parseDuration('4:12')).toBe(252)
    expect(parseDuration('1:02:03')).toBe(3723)
    expect(parseDuration('4:75')).toBeNull()
    expect(parseDuration('')).toBeNull()
  })

  it('makes URL slugs from titles', () => {
    expect(slugify('Coral & Concrete')).toBe('coral-and-concrete')
    expect(slugify('Halflight (Original Score)')).toBe(
      'halflight-original-score',
    )
    expect(slugify('Café Noir')).toBe('cafe-noir')
  })

  it('accepts a year, a month or an exact date', () => {
    expect(isPartialDate('2019')).toBe(true)
    expect(isPartialDate('2019-05')).toBe(true)
    expect(isPartialDate('2024-02-29')).toBe(true)
    expect(isPartialDate('2023-02-29')).toBe(false)
    expect(isPartialDate('2019-13')).toBe(false)
    expect(isPartialDate('201')).toBe(false)
    expect(isPartialDate('')).toBe(false)
  })

  it('shows only the parts of a date that are known', () => {
    expect(formatDate('2019')).toBe('2019')
    expect(formatDate('2019-05')).toBe('May 2019')
    expect(formatDate('2019-05-14')).toBe('14 May 2019')
  })

  it('lists artists, most used first', () => {
    expect(
      projectArtists([
        { artist: 'Ilse' },
        { artist: 'Wren' },
        { artist: 'Wren' },
        { artist: ' ' },
      ]),
    ).toEqual(['Wren', 'Ilse'])
  })
})
