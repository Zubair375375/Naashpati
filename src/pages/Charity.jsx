import { useEffect } from "react";
import { Link } from "react-router-dom";
import { FaHandsHelping, FaHeart, FaSeedling } from "react-icons/fa";

const Charity = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="bg-white text-[#171717]">
      <section className="px-4 pb-8 pt-8 sm:px-6 lg:px-8 lg:pt-12">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#171717]">
          <img
            src="/assets/logos/customer-protection.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-black/65" />
          <div className="relative px-6 py-20 text-center text-white sm:px-10 sm:py-28">
            <img
              src="/assets/logos/Logo_White.png"
              alt="Naashpati"
              className="mx-auto h-12 w-auto sm:h-16"
            />
            <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-[#EEFFDE] sm:text-sm">
              Beauty lies in the good we do
            </p>
            <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-black uppercase tracking-tight sm:text-5xl lg:text-6xl">
              Charity starts with us
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-white/90 sm:text-lg sm:leading-8">
              Supporting meaningful causes and spreading hope to communities that
              need it most.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#527f00]">
              Our belief
            </p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
              A little kindness can go a long way
            </h2>
            <p className="mt-5 text-base leading-7 text-gray-600 sm:text-lg sm:leading-8">
              We believe in the power of compassion and the importance of
              standing together. Every act of kindness is an opportunity to
              bring hope and make a positive difference.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl bg-[#f7faF3] p-7">
              <FaHeart className="h-7 w-7 text-[#68a300]" aria-hidden="true" />
              <h3 className="mt-5 text-xl font-bold">Care with compassion</h3>
              <p className="mt-3 leading-7 text-gray-600">
                Kindness begins with recognizing the needs of others and
                treating everyone with dignity.
              </p>
            </div>
            <div className="rounded-2xl bg-[#f7faF3] p-7">
              <FaHandsHelping className="h-7 w-7 text-[#68a300]" aria-hidden="true" />
              <h3 className="mt-5 text-xl font-bold">Stand together</h3>
              <p className="mt-3 leading-7 text-gray-600">
                Communities grow stronger when people come together to support
                meaningful causes.
              </p>
            </div>
            <div className="rounded-2xl bg-[#f7faF3] p-7">
              <FaSeedling className="h-7 w-7 text-[#68a300]" aria-hidden="true" />
              <h3 className="mt-5 text-xl font-bold">Spread hope</h3>
              <p className="mt-3 leading-7 text-gray-600">
                Small steps can inspire positive change and help create a
                brighter future.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 pt-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl rounded-3xl bg-[#171717] px-6 py-10 text-center text-white sm:px-10 sm:py-14">
          <h2 className="text-2xl font-bold sm:text-3xl">Have a question?</h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-white/80">
            Get in touch to learn more about charity at Naashpati.
          </p>
          <Link
            to="/contact"
            className="mt-7 inline-flex rounded-full bg-[#EEFFDE] px-7 py-3 font-semibold text-[#171717] transition hover:bg-white"
          >
            Contact us
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Charity;
