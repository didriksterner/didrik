import { describe, expect, it } from 'vitest'

import { projectInput } from '@/lib/catalog-schema'
import {
  formatBytes,
  formatFromName,
  uploadIdFromCover,
} from '@/lib/upload-limits'
import { emptyProjectForm, formToInput } from './project-form-model'
import { guessKind } from './vault-section'

const id = '4cc2cda9-c41f-473d-ad73-6f21613da2cd'

describe('upload helpers', () => {
  it('formats sizes and formats', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(7_352_377)).toBe('7.0 MB')
    expect(formatBytes(22.3 * 1024 ** 3)).toBe('22 GB')
    expect(formatFromName('mix.final.wav')).toBe('WAV')
    expect(formatFromName('README')).toBe('')
  })

  it('reads upload ids only from cover paths it created', () => {
    expect(uploadIdFromCover(`/media/${id}`)).toBe(id)
    expect(uploadIdFromCover('/img/salt-year.png')).toBeNull()
    expect(uploadIdFromCover('/media/../secret')).toBeNull()
  })

  it('guesses the kind of a vault file', () => {
    expect(guessKind('LP3 week 1.als')).toBe('session')
    expect(guessKind('lyrics.pdf')).toBe('lyrics')
    expect(guessKind('sleeve.tif')).toBe('artwork')
    expect(guessKind('memo.m4a')).toBe('demo')
    expect(guessKind('master.wav')).toBe('master')
  })
})

describe('vault rows in the editor', () => {
  it('sends upload details only for uploaded files', () => {
    const values = emptyProjectForm('BC-012')
    values.title = 'T'
    values.slug = 't'
    values.tracks = []
    values.files = [
      {
        kind: 'stems',
        label: 'Stems',
        format: 'ZIP',
        size: '7.0 MB',
        added: '2026-12-01',
        uploadId: id,
        fileName: 'stems.zip',
        bytes: 7_352_377,
      },
      {
        kind: 'lyrics',
        label: 'Lyrics',
        format: 'PDF',
        size: '1 MB',
        added: '2026-12-01',
        uploadId: '',
        fileName: '',
        bytes: 0,
      },
    ]
    const input = formToInput(values)
    expect(input.files[0]).toMatchObject({ uploadId: id, bytes: 7_352_377 })
    expect(input.files[1]).not.toHaveProperty('uploadId')
    expect(projectInput.safeParse(input).success).toBe(true)
  })

  it('refuses unfinished upload ids', () => {
    const values = emptyProjectForm('BC-012')
    values.title = 'T'
    values.slug = 't'
    values.tracks = []
    values.files = [
      {
        kind: 'stems',
        label: 'Stems',
        format: '',
        size: '',
        added: '2026-12-01',
        uploadId: 'pending:abc',
        fileName: 'a',
        bytes: 1,
      },
    ]
    expect(projectInput.safeParse(formToInput(values)).success).toBe(false)
  })
})
