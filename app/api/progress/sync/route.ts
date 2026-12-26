import { getVerifiedUid, db } from 'lib/firebase-admin';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const MAX_BODY_CHARS = 16_000;

const text = z.string().max(1000).nullish();
const link = z.string().max(4000).nullish();
const amount = z.number().finite().nonnegative().optional();

// Mirrors IRecentMovie. Unknown keys are dropped, so nothing else gets stored.
const movieSchema = z.object({
  id: z.string().regex(/^[\w-]{1,128}$/),
  slug: text,
  thumb_url: link,
  name: text,
  origin_name: text,
  lang: text,
  quality: text,
  progressTime: amount,
  progressEpIndex: amount,
  progressEpLink: link,
  progressDuration: amount,
});

/**
 * sendBeacon target for last-gasp progress saves during `pagehide`. Writes the
 * full entry to `recentMovies/{uid}/movies/{movieId}`.
 *
 * The Admin SDK bypasses Firestore rules, so the uid must come from the
 * verified ID token, never from the body. A beacon can't set headers, which is
 * why the token travels in the payload.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    if (body.length > MAX_BODY_CHARS) {
      return NextResponse.json({ message: 'payload too large' }, { status: 413 });
    }

    const json = parseJson(body);
    const idToken = typeof json?.idToken === 'string' ? json.idToken : '';
    const uid = idToken ? await getVerifiedUid(idToken) : null;
    if (!uid) {
      return NextResponse.json({ message: 'unauthorized' }, { status: 401 });
    }

    const parsed = movieSchema.safeParse(json.movie);
    if (!parsed.success) {
      return NextResponse.json({ message: 'invalid payload' }, { status: 400 });
    }
    const movie = parsed.data;

    await db
      .collection('recentMovies')
      .doc(uid)
      .collection('movies')
      .doc(movie.id)
      .set({ ...movie, userId: uid, updatedAt: Date.now() }, { merge: true });

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error('progress sync error:', error.message);
    return NextResponse.json({ message: 'error' }, { status: 500 });
  }
}

function parseJson(body: string): any {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}
