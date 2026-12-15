import { describe, expect, it } from 'vitest'

import { projectInput } from '@/lib/catalog-schema'
import { sniffAudioType } from '@/lib/file-sniff'
import { isAudioFile } from '@/lib/upload-limits'
import { emptyProjectForm, formToInput } from './project-form-model'
import { titleFromFileName } from './upload-client'

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(
    parts.flatMap((p) =>
      typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p,
    ),
  )

describe('audio uploads', () => {
  it('recognises audio formats from their first bytes', () => {
    expect(sniffAudioType(bytes('ID3', [4, 0]))).toBe('audio/mpeg')
    expect(sniffAudioType(bytes([0xff, 0xfb, 0x90]))).toBe('audio/mpeg')
    expect(sniffAudioType(bytes([0xff, 0xf1, 0x50]))).toBe('audio/aac')
    expect(sniffAudioType(bytes('RIFF', [0, 0, 0, 0], 'WAVE'))).toBe(
      'audio/wav',
    )
    expect(sniffAudioType(bytes('fLaC'))).toBe('audio/flac')
    expect(sniffAudioType(bytes('OggS'))).toBe('audio/ogg')
    expect(sniffAudioType(bytes([0, 0, 0, 32], 'ftypM4A '))).toBe('audio/mp4')
    expect(sniffAudioType(bytes('<html>'))).toBeNull()
    expect(sniffAudioType(bytes('PK', [3, 4]))).toBeNull()
  })

  it('accepts audio by type or extension', () => {
    expect(isAudioFile('song.flac', '')).toBe(true)
    expect(isAudioFile('x', 'audio/x-m4a')).toBe(true)
    expect(isAudioFile('notes.pdf', 'application/pdf')).toBe(false)
  })

  it('turns file names into track titles', () => {
    expect(titleFromFileName('03 - Salt Year (final mix).wav')).toBe(
      'Salt Year (final mix)',
    )
    expect(titleFromFileName('1. Low Water.mp3')).toBe('Low Water')
    expect(titleFromFileName('night_bus_take2.m4a')).toBe('night bus take2')
    expect(titleFromFileName('1999.mp3')).toBe('1999')
  })

  it('sends recordings with their tracks, and refuses unfinished ones', () => {
    const values = emptyProjectForm('BC-012')
    values.title = 'T'
    values.slug = 't'
    const id = '4cc2cda9-c41f-473d-ad73-6f21613da2cd'
    values.tracks = [
      {
        title: 'A',
        duration: '4:12',
        note: '',
        audioId: id,
        audioName: 'a.mp3',
      },
      { title: 'B', duration: '1:00', note: '', audioId: '', audioName: '' },
    ]
    const input = formToInput(values)
    expect(input.tracks[0]).toMatchObject({ audioId: id, duration: 252 })
    expect(input.tracks[1]).not.toHaveProperty('audioId')
    expect(projectInput.safeParse(input).success).toBe(true)

    values.tracks[0].audioId = 'pending:abc'
    expect(projectInput.safeParse(formToInput(values)).success).toBe(false)
  })
})
