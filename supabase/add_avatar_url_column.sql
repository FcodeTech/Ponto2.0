-- Adiciona coluna avatar_url na tabela public.users para armazenar a URL pública da foto de perfil
-- Execute este script no SQL Editor do Supabase (é seguro executar mais de uma vez).

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Garante que o bucket system-assets aceita imagens (inclui leitura pública e upload autenticado)
-- (As políticas abaixo só são criadas se ainda não existirem)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read system-assets'
    ) THEN
        CREATE POLICY "Public read system-assets" ON storage.objects
        FOR SELECT USING (bucket_id = 'system-assets');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated upload system-assets'
    ) THEN
        CREATE POLICY "Authenticated upload system-assets" ON storage.objects
        FOR INSERT WITH CHECK (bucket_id = 'system-assets' AND auth.role() = 'authenticated');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated update system-assets'
    ) THEN
        CREATE POLICY "Authenticated update system-assets" ON storage.objects
        FOR UPDATE USING (bucket_id = 'system-assets' AND auth.role() = 'authenticated');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated delete system-assets'
    ) THEN
        CREATE POLICY "Authenticated delete system-assets" ON storage.objects
        FOR DELETE USING (bucket_id = 'system-assets' AND auth.role() = 'authenticated');
    END IF;
END $$;

-- Verificação
SELECT id, name, email, avatar_url FROM public.users LIMIT 5;
