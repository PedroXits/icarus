import logoIcarus from "../../assets/images/logo-icarus.png";

import "./Login.css";

export default function Login() {
    return (
        <main className="login-page">

            {/* lado esquerdo (logo) */}
            <section className="login-brand">
                <div className="login-brand-content">
                    <img
                        src={logoIcarus}
                        alt="Icarus Gestão Jurídica"
                        className="login-logo"
                    />

                    <span className="login-brand-divider" />

                    <p className="login-brand-description">
                        Expanda a sua gestão para novos horizontes.
                    </p>

                    <span className="login-brand-office">SSB ADVOCACIA</span>
                </div>
            </section>

            <section className="login-content">
                
            </section>

        </main>
    );
}