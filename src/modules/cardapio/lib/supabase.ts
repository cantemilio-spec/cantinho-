// Cliente Supabase do módulo.
// SE O PROJETO JÁ TEM UM CLIENTE (ex.: src/lib/supabase.ts), troque o conteúdo deste arquivo por:
//   export { supabase } from "@/lib/supabase";   // ajuste o caminho
// Assim não existe um segundo cliente. Somente a chave ANON (pública) é usada no navegador;
// a chave service_role fica só na Edge Function.
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey);
