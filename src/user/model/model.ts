import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({ length: 50, unique: true })
  username!: string;

  @Column({ name: 'password_hash',length: 255 })
  passwordHash!: string;

  @Column({ length: 20 })
  whatsapp!: string;
  
  @Column({ length: 20 })
  role!: string;

  @Column({ name: 'password_changed', default: false })
  passwordChanged!: boolean;

  @CreateDateColumn({ name: 'created_date' })
  createdDate!: Date;

  @UpdateDateColumn({ name: 'updated_date' })
  updatedDate!: Date;
}