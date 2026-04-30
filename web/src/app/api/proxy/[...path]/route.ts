import { serverFetch } from '@/lib/auth/serverFetch';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const url = `${process.env.API_URL}/${path.join('/')}`;

  const res = await serverFetch(url, {
    method: 'GET',
    headers: {
      'content-type': 'application/json',
    },
  });

  return new Response(res.body, {
    status: res.status,
    headers: res.headers,
  });
}