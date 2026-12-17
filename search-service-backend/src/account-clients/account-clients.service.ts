import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AccountClient } from './account-client.schema.js';
import { CreateAccountClientDto } from './create-account-client.dto.js';

@Injectable()
export class AccountClientsService {
  constructor(@InjectModel(AccountClient.name) private readonly clients: Model<AccountClient>) {}

  async list(ownerId: string) {
    const clients = await this.clients.find({ ownerId }).select('_id fullName phone email').sort({ fullName: 1, _id: 1 }).exec();
    return clients.map(client => ({ _id: String(client._id), fullName: client.fullName, phone: client.phone, email: client.email }));
  }

  async create(ownerId: string, input: CreateAccountClientDto) {
    await this.clients.init();
    try {
      const client = await this.clients.create({ ownerId, fullName: input.fullName, phone: input.phone, email: input.email });
      return { _id: String(client._id), fullName: client.fullName, phone: client.phone, email: client.email };
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
        throw new ConflictException('Ese correo ya está registrado en tu listado de clientes.');
      }
      throw error;
    }
  }

  async remove(ownerId: string, id: string): Promise<{ removed: true }> {
    const removed = await this.clients.findOneAndDelete({ _id: new Types.ObjectId(id), ownerId }).exec();
    if (!removed) throw new NotFoundException('Cliente no encontrado.');
    return { removed: true };
  }
}
