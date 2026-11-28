import { ChangeReservationStatusUseCase, REASON_REQUIRED } from '../usecases/ChangeReservationStatusUseCase';

function setup() {
  const repository = { changeStatus: jest.fn().mockResolvedValue(undefined) };
  return { repository, useCase: new ChangeReservationStatusUseCase(repository) };
}

describe('ChangeReservationStatusUseCase', () => {
  it('confirma sin pedir motivo', async () => {
    const { useCase, repository } = setup();

    await useCase.execute('r-1', 'confirmada', 'ignorado');

    expect(repository.changeStatus).toHaveBeenCalledWith('r-1', 'confirmada', undefined);
  });

  it('cancelar exige motivo de al menos 3 letras y no llama al API sin él', async () => {
    const { useCase, repository } = setup();

    await expect(useCase.execute('r-1', 'cancelada', '  no ')).rejects.toThrow(REASON_REQUIRED);
    expect(repository.changeStatus).not.toHaveBeenCalled();
  });

  it('cancela con el motivo sin espacios de más', async () => {
    const { useCase, repository } = setup();

    await useCase.execute('r-1', 'cancelada', '  El cliente llamó  ');

    expect(repository.changeStatus).toHaveBeenCalledWith('r-1', 'cancelada', 'El cliente llamó');
  });

  it('rechaza un motivo de más de 300 caracteres', async () => {
    const { useCase } = setup();

    await expect(useCase.execute('r-1', 'cancelada', 'x'.repeat(301))).rejects.toThrow('hasta 300');
  });

  it('una reserva ya cerrada no llama al API (conflicto con mensaje)', async () => {
    const { useCase, repository } = setup();
    await expect(
      useCase.execute('r-1', 'confirmada', undefined, { status: 'completada' }),
    ).rejects.toMatchObject({ kind: 'conflict', message: 'Esa reserva ya no se puede modificar.' });
    expect(repository.changeStatus).not.toHaveBeenCalled();
  });

  it('pendiente → completada se rechaza antes de llamar al API', async () => {
    const { useCase, repository } = setup();
    await expect(
      useCase.execute('r-1', 'completada', undefined, { status: 'pendiente' }),
    ).rejects.toMatchObject({ kind: 'conflict' });
    expect(repository.changeStatus).not.toHaveBeenCalled();
  });

  it('no_show antes de la hora se rechaza; después se envía', async () => {
    const { useCase, repository } = setup();
    const futura = new Date(Date.now() + 3_600_000);
    await expect(
      useCase.execute('r-1', 'no_show', undefined, { status: 'confirmada', dateTime: futura }),
    ).rejects.toMatchObject({ kind: 'conflict' });
    await useCase.execute('r-1', 'no_show', undefined, {
      status: 'confirmada',
      dateTime: new Date(Date.now() - 3_600_000),
    });
    expect(repository.changeStatus).toHaveBeenCalledWith('r-1', 'no_show', undefined);
  });
});
