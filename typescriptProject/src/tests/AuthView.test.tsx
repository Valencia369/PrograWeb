import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthView } from '../views/containers/AuthView';

describe('AuthView', () => {
  it('permite enviar credenciales en modo login', async () => {
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);

    render(<AuthView onLogin={onLogin} onRegister={onRegister} />);

    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'rodrigo' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(onLogin).toHaveBeenCalledWith('rodrigo', '1234');
    });
    expect(onRegister).not.toHaveBeenCalled();
  });

  it('permite cambiar a modo registro y crear cuenta', async () => {
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);

    render(<AuthView onLogin={onLogin} onRegister={onRegister} />);

    fireEvent.click(screen.getByRole('button', { name: 'Registrarse' }));
    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'nuevo' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'abcd' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(onRegister).toHaveBeenCalledWith('nuevo', 'abcd');
    });
  });
});
