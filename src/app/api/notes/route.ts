import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

async function getAuthUserId(req: NextRequest): Promise<string | null> {
  const uid = req.cookies.get('ciphernote_uid')?.value;
  if (!uid) return null;
  const user = await db.user.findUnique({ where: { id: uid } });
  return user ? user.id : null;
}

// GET - list notes
export async function GET(req: NextRequest) {
  try {
    const userId = await getAuthUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });
    }

    const notes = await db.note.findMany({
      where: { userId },
      orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
    });

    return NextResponse.json(notes);
  } catch (error) {
    console.error('Notes GET error:', error);
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 });
  }
}

// POST - create or update note
export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });
    }

    const body = await req.json();
    const { id, title, ciphertext, colorTag, isPinned, isArchived } = body;

    if (!ciphertext) {
      return NextResponse.json({ error: 'Зашифрованный текст обязателен' }, { status: 400 });
    }

    if (id) {
      // Update existing note
      const existing = await db.note.findUnique({ where: { id } });
      if (!existing || existing.userId !== userId) {
        return NextResponse.json({ error: 'Заметка не найдена' }, { status: 404 });
      }

      const updated = await db.note.update({
        where: { id },
        data: {
          title: title ?? existing.title,
          ciphertext: ciphertext ?? existing.ciphertext,
          colorTag: colorTag ?? existing.colorTag,
          isPinned: isPinned ?? existing.isPinned,
          isArchived: isArchived ?? existing.isArchived,
        },
      });

      return NextResponse.json(updated);
    }

    // Create new note
    const note = await db.note.create({
      data: {
        title: title || 'Без названия',
        ciphertext,
        userId,
        colorTag: colorTag || 'default',
        isPinned: isPinned || false,
        isArchived: isArchived || false,
      },
    });

    return NextResponse.json(note, { status: 201 });
  } catch (error) {
    console.error('Notes POST error:', error);
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 });
  }
}

// DELETE - delete note
export async function DELETE(req: NextRequest) {
  try {
    const userId = await getAuthUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID заметки обязателен' }, { status: 400 });
    }

    const existing = await db.note.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      return NextResponse.json({ error: 'Заметка не найдена' }, { status: 404 });
    }

    await db.note.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Notes DELETE error:', error);
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 });
  }
}
