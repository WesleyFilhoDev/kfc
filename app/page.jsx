import Loader from '@/components/Loader';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Cardapio from '@/components/Cardapio';
import Historia from '@/components/Historia';
import ComoPedir from '@/components/ComoPedir';
import FaixaApp from '@/components/FaixaApp';
import Footer from '@/components/Footer';
import KfcMotor from '@/components/KfcMotor';

export default function Home() {
  return (
    <>
      {/* ======================= TELA DE LOADING ======================= */}
      <Loader />

      {/* ============================ HOME ============================= */}
      <Header />
      <main>
        <Hero />
        <Cardapio />
        <Historia />
        <ComoPedir />
        <FaixaApp />
      </main>
      <Footer />

      <KfcMotor />
    </>
  );
}
