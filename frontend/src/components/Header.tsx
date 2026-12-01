import { useEffect, useState } from "react";
import { Bell, Clock3 } from "lucide-react";

import "./Header.css";

// para aut
interface HeaderProps {
    title: string;
    subtitle: string;
    userName?: string;
    userRole?: string;
}

export default function Header({
    title,
    subtitle,
    userName = "Larissa Mendes",
    userRole = "Advogada",
}: HeaderProps) {

    const [showNotificationToast, setShowNotificationToast] = useState(false);

    // faz a notificação desaparecer após 4 segundos
    useEffect(() => {
        if (!showNotificationToast) return;

        const timeoutId = window.setTimeout(() => {
            setShowNotificationToast(false);
        }, 4000);

        return () => window.clearTimeout(timeoutId);
    }, [showNotificationToast]);

    // iniciais com base no nome exibido no perfil
    const initials = userName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((name) => name[0])
        .join("")
        .toUpperCase();

        return (
            <header className="dashboard-header">
                {/* título e mensagem */}
                <div className="header-title">
                    <h1>{title}</h1>
                    <p>{subtitle}</p>
                </div>

                {/* notificações e perfil*/}
                <div className="header-actions">

                {/* botão de notificações */}
                <button
                    type="button"
                    className="header-notifications"
                    aria-label="Notificações"
                    onClick={() => setShowNotificationToast(true)}
                >
                    <Bell size={25} strokeWidth={1.8} />
                    <span className="notification-dot"></span>
                </button>

                <div className="header-divider"></div>

                {/* perfil usuário */}
                <div className="header-profile">
                    <div className="profile-avatar">
                        {initials}
                    </div>

                    <div className="profile-info">
                        <strong>{userName}</strong>
                        <span>{userRole}</span>
                    </div>

                </div>
            </div>

            {/* notificação temporária */}
            {showNotificationToast && (
                <div className="header-toast" role="status" aria-live="polite">

                    <Clock3
                        size={25}
                        className="header-toast-icon"
                    />

                    <div>
                        <strong>Notificações</strong>

                        <p>
                            Essa função estará disponível futuramente.
                        </p>
                    </div>

                </div>
            )}

        </header>
    );
}