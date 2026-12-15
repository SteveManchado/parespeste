import { redirect } from 'next/navigation';

// la ficha propia vive en /cuenta; /perfil es la dirección que la gente escribe a mano
export default function Page() {
  redirect('/cuenta');
}
