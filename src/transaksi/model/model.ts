import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    UpdateDateColumn,
    CreateDateColumn,
  } from "typeorm";
  
  @Entity("transactions")
  export class Transaksi {
    @PrimaryGeneratedColumn("uuid")
    id!: string;
  
    @Column({ length: 50 })
    type!: string;
  
    @Column({ length: 100 })
    channel!: string;
  
    @Column({  name: 'transaction_date', type: "timestamp" })
    transactionDate!: Date;
  
    @Column({ type: "decimal", precision: 15, scale: 2 })
    amount!: number;
  
    @Column({ name: 'is_deleted', default: false })
    isDeleted!: boolean;

    @Column({ length: 100 })
    createdBy!: string;
  
    @CreateDateColumn({ name: 'created_date'})
    createdDate!: Date;

    @UpdateDateColumn({ name: 'updated_date'})
    updatedDate!: Date;

    @Column({type: 'jsonb'})
    detail!: DetailOrder[];
  
    @Column({ length: 255, nullable: true })
    file?: string;
  
    // Relationship with User
    // @ManyToOne(() => User, { onDelete: "CASCADE" })
    // @JoinColumn({ name: "userId" })
    // user!: User;
  
    // @Column()
    // userId?: number;
  }

  export interface DetailOrder{
    id:string
    name:string
    quantity: number
    amount:number
  }